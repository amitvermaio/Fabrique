-- Demonstration prices are INR paise. No Auth users, sessions or verification badges are seeded.
begin;
select pg_advisory_xact_lock(hashtext('fabrique-demo-catalog'));
insert into categories(name,slug) values
 ('Men','men'),('Women','women'),('Kids','kids'),('Accessories','accessories')
on conflict (slug) do nothing;
insert into collections(slug,name,description) values
 ('coastal','The Coastal Edit','Wind-ready layers and soft neutrals.'),
 ('everyday','Everyday Essentials','Wardrobe staples for the working week.'),
 ('weekend','Weekend Away','Relaxed pieces for days off.')
on conflict (slug) do nothing;

do $$
declare
 r record;
 product uuid;
 sizes text[];
 label text;
begin
 for r in select * from (values
  (1,'men','Oxford Cotton Shirt','Sky blue',249900,'1596755094514-f87e34085b2c','A button-down collar and box pleat give the washed cotton room to move.'),
  (2,'men','Harbour Crew Tee','Chalk',99900,'1521572163474-6864f9cf17ab','A dry cotton jersey with a clean ribbed neckline.'),
  (3,'men','Selvedge Straight Jeans','Indigo',399900,'1542272604-787c3835535d','Mid-rise denim cut straight through the leg with copper rivets.'),
  (4,'men','Ridge Field Jacket','Olive',649900,'1551028719-00167b16eac5','A lined utility layer with four patch pockets and a concealed drawcord.'),
  (5,'men','Merino Rib Pullover','Stone',429900,'1612423284934-2850a4ea6b0f','Fine merino ribs hold warmth without adding bulk under a jacket.'),
  (6,'men','Tailored Chino','Tobacco',329900,'1473966968600-fa801b869a1a','Single pleats and a subtle taper in brushed cotton twill.'),
  (7,'men','Camp Collar Linen Shirt','Natural',289900,'1602810318383-e386cc2a3ccf','An open collar and short sleeves in breathable flax linen.'),
  (8,'men','Studio Zip Hoodie','Graphite',299900,'1556821840-3a63f95609a7','Loopback fleece with a double hood and metal zip.'),
  (9,'men','Unstructured Wool Blazer','Navy',849900,'1507679799987-c73779587ccf','Soft shoulders and half lining for an easy tailored fit.'),
  (10,'men','Everyday Polo','Ink',179900,'1586790170083-2f9ceadc732d','Cotton piqué finished with a two-button placket and side vents.'),
  (11,'women','Coastal Trench Coat','Camel',899900,'1539533018447-63fcce2678e3','Water-resistant gabardine with a storm flap and removable belt.'),
  (12,'women','Silk Bias Midi Dress','Sage',599900,'1572804013309-59a88b7e92f1','A draped neckline and bias-cut skirt that moves with each step.'),
  (13,'women','Wide Leg Trouser','Sand',349900,'1506629082955-511b1aa562c8','A high waist and double pleats in a fluid linen blend.'),
  (14,'women','Ribbed Boatneck Knit','Ivory',329900,'1576566588028-4147f3842f27','A wide neckline frames a softly ribbed cotton knit.'),
  (15,'women','Garden Wrap Dress','Rose',449900,'1496747611176-843222e1e57c','A tie waist adjusts the fit of a floral poplin skirt.'),
  (16,'women','Cropped Denim Jacket','Mid blue',449900,'1543076447-215ad9ba6923','Washed denim with a boxy silhouette and contrast stitching.'),
  (17,'women','Pleated Satin Skirt','Bronze',289900,'1583496661160-fb5886a0aaaa','Permanent knife pleats and a soft stretch waist.'),
  (18,'women','Essential Jersey Tank','White',89900,'1503342217505-b0a15ec3261c','Double-layered cotton jersey with a close fit.'),
  (19,'women','Poplin Tunic','Cloud',279900,'1483985988355-763728e1935b','A long curved hem and dropped shoulders in crisp cotton.'),
  (20,'women','City Tailored Jacket','Black',649900,'1483985988355-763728e1935b','A single-button blazer with a long lapel and welt pockets.'),
  (21,'kids','Playground Cotton Tee','Mango',69900,'1503919005314-30d93d07d823','Soft combed jersey and a stretchy rib neck for easy dressing.'),
  (22,'kids','Little Explorer Overalls','Denim',189900,'1519238263530-99bdd11df2ea','Adjustable straps and roomy pockets in washed denim.'),
  (23,'kids','Seaside Sundress','Coral',149900,'1471286174890-9c112ffca5b4','Lightweight cotton voile with a gathered skirt and lined bodice.'),
  (24,'kids','Trail Sweatshirt','Pine',129900,'1519457431-44ccd64a579b','Brushed fleece and raglan sleeves for chilly afternoons.'),
  (25,'kids','Pebble Joggers','Grey',109900,'1503454537195-1dcabb73ffb9','A pull-on waistband and ribbed ankles in soft jersey.'),
  (26,'kids','Cloud Pyjama Set','Lavender',139900,'1519689680058-324335c77eba','A breathable two-piece sleep set with flat seams.'),
  (27,'kids','Picnic Check Shirt','Blue check',119900,'1514090458221-65bb69cf63e6','A relaxed collar and curved hem in yarn-dyed cotton.'),
  (28,'kids','Weekend Shorts','Sky',79900,'1519340241574-2cec6aef0c01','Elastic-waist cotton shorts with deep side pockets.'),
  (29,'kids','Meadow Party Dress','Butter',219900,'1518831959646-742c3a14ebf7','A lined cotton dress with a full skirt and covered buttons.'),
  (30,'kids','Scout Raincoat','Mustard',249900,'1503919005314-30d93d07d823','A hooded shell with taped seams and reflective trim.'),
  (31,'accessories','Market Canvas Tote','Ecru',149900,'1553062407-98eeb64c6a62','Heavy canvas with reinforced handles and a key loop.'),
  (32,'accessories','Saddle Leather Bag','Cognac',549900,'1548036328-c9fa89d128fa','A structured shoulder bag with an adjustable strap.'),
  (33,'accessories','Classic Aviators','Gold',249900,'1511499767150-a48a237f0083','Light metal frames with softly tinted lenses.'),
  (34,'accessories','Cashmere Scarf','Oat',379900,'1520903920243-00d872a2d1c9','A fine woven scarf with short fringed ends.'),
  (35,'accessories','Weekend Cap','Navy',99900,'1588850561407-ed78c282e89b','Six washed cotton panels with a brass adjuster.'),
  (36,'accessories','Ribbed Beanie','Charcoal',129900,'1576871337622-98d48d1cf531','A deep turn-up cuff in a warm wool blend.'),
  (37,'accessories','Transit Backpack','Black',359900,'1553062407-98eeb64c6a62','Padded straps and a separate sleeve for a laptop.'),
  (38,'accessories','Mini Crossbody','Burgundy',329900,'1584917865442-de89df76afd3','A compact zip bag with a removable leather strap.'),
  (39,'accessories','Acetate Sunglasses','Tortoise',289900,'1572635196237-14b3f281503f','Rounded acetate frames with slim arms.'),
  (40,'accessories','Everyday Watch','Silver',499900,'1523275335684-37898b6baf30','A brushed steel case with a pared-back dial.')
 ) as catalog(n,category,title,shade,paise,photo,blurb) loop
   insert into products(category_id,slug,name,description,published)
   select id,lower(replace(r.title,' ','-')),r.title,r.blurb,true from categories where slug=r.category
   on conflict(slug) do nothing returning id into product;
   if product is null then
     -- Only repair a partial demo product, never attach rows to an owner-created slug.
     select p.id into product from products p where p.slug=lower(replace(r.title,' ','-'))
     and exists(select from product_variants v where v.product_id=p.id and v.sku like 'FAB-'||lpad(r.n::text,3,'0')||'-%');
     if product is null then continue; end if;
   end if;
   sizes := case r.category when 'accessories' then array['One size']
     when 'kids' then array['4Y','6Y','8Y','10Y'] else array['XS','S','M','L','XL'] end;
   foreach label in array sizes loop
     insert into product_variants(product_id,size,color,sku,price,compare_at_price,currency,stock)
     values(product,label,r.shade,'FAB-'||lpad(r.n::text,3,'0')||'-'||replace(upper(label),' ',''),
       r.paise,case when r.n%3=0 then r.paise+50000 end,'INR',5+(r.n*7+length(label))%24) on conflict do nothing;
   end loop;
   insert into product_images(product_id,url,alt)
   values(product,'https://images.unsplash.com/photo-'||r.photo||'?auto=format&fit=crop&w=900&q=85',r.title||' in '||r.shade) on conflict(product_id,position) do nothing;
   insert into collection_products(product_id,collection_id)
   select product,id from collections where slug=case
    when r.n in (1,5,7,11,13,14,23,33,34,35) then 'coastal'
    when r.n%2=0 then 'weekend' else 'everyday' end on conflict do nothing;
   if r.n in (1,2,3,7,11,14,21,22,24,31,32,37) and not exists(select from reviews where product_id=product and user_id is null) then
     insert into reviews(product_id,user_id,display_name,rating,body,approved)
     values(product,null,(array['Mira','Dev','Asha','Riya','Kabir'])[1+r.n%5],4+r.n%2,
     case r.n
      when 1 then 'The collar holds its shape even after a few washes.'
      when 2 then 'Slightly boxy, which is exactly how I like a plain tee.'
      when 3 then 'Stiff on day one but the denim softened beautifully.'
      when 7 then 'Light enough for humid afternoons. I wear it open over a vest.'
      when 11 then 'The belt sits at just the right height. Plenty of room for a jumper.'
      when 14 then 'The neckline stays put and the knit feels soft against my skin.'
      when 21 then 'The colour survived our first round of playground stains.'
      when 22 then 'Adjustable straps leave space for a growth spurt.'
      when 24 then 'My son likes how soft the inside feels.'
      when 31 then 'Long enough handles to carry over a coat.'
      when 32 then 'Fits my phone and wallet without losing its shape.'
      else 'The laptop sleeve is snug and the straps feel good on my commute.' end,true);
   end if;
 end loop;
end $$;

insert into coupons(code,percent_off,amount_off,currency,minimum,max_discount) values
 ('WELCOME10',10,null,'INR',99900,30000),('FABRIQUE20',20,null,'INR',249900,75000),
 ('FLAT200',null,20000,'INR',149900,50000)
on conflict(code) do nothing;
insert into shipping_methods(code,name,price,currency,min_days,max_days,free_from) values
 ('standard','Standard delivery',9900,'INR',4,7,199900),('express','Express delivery',19900,'INR',1,3,null)
on conflict(code) do nothing;
commit;
