create table public.request_limits(
 bucket text primary key check(bucket ~ '^[a-f0-9]{64}$'),
 hits integer not null check(hits>0),
 expires_at timestamptz not null,
 updated_at timestamptz not null default now()
);
create index request_expiry on public.request_limits(expires_at);
alter table public.request_limits enable row level security;
revoke all on public.request_limits from public,anon,authenticated;
grant select,insert,update,delete on public.request_limits to service_role;
create trigger touch before update on public.request_limits for each row execute function private.touch_row();

create function public.take_request(bucket_key text, ceiling_count integer, window_seconds integer)
returns boolean language plpgsql set search_path=public,pg_temp as $$
declare allowed boolean;
begin
 if ceiling_count is null or ceiling_count not between 1 and 1000
 or window_seconds is null or window_seconds not between 1 and 3600 then
 raise exception 'Invalid quota';
 end if;
 delete from request_limits where bucket in (
 select bucket from request_limits where expires_at <= now() order by expires_at limit 32 for update skip locked
 );
 insert into request_limits as r(bucket,hits,expires_at)
 values(bucket_key,1,now()+make_interval(secs=>window_seconds))
 on conflict(bucket) do update set
 hits=case when r.expires_at<=now() then 1 else r.hits+1 end,
 expires_at=case when r.expires_at<=now() then excluded.expires_at else r.expires_at end
 where r.hits<ceiling_count or r.expires_at<=now()
 returning true into allowed;
 return coalesce(allowed,false);
end $$;
revoke all on function public.take_request(text,integer,integer) from public,anon,authenticated;
grant execute on function public.take_request(text,integer,integer) to service_role;
