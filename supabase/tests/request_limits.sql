-- Run in a transaction and roll back.
set local role anon;
do $$begin
 begin perform take_request(repeat('a',64),1,60);raise exception 'Anonymous access';exception when insufficient_privilege then null;end;
end$$;
set local role authenticated;
do $$begin
 begin perform 1 from request_limits;raise exception 'Customer access';exception when insufficient_privilege then null;end;
end$$;
set local role service_role;
do $$declare k text:=repeat('b',64);begin
 if not take_request(k,1,60) then raise exception 'First request';end if;
 if take_request(k,1,60) then raise exception 'Limit';end if;
 update request_limits set expires_at=now()-interval '1 minute' where bucket=k;
 if not take_request(k,1,60) then raise exception 'Reset';end if;
end$$;
reset role;
