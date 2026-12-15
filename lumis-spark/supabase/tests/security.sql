-- Behaviour and security tests. Runs after stubs + migrations + seed on a throwaway database.
\set ON_ERROR_STOP on
create function public.expect_error(q text, label text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then raise notice 'PASS %  (%)', label, sqlerrm; return; end;
  raise exception 'FAIL %', label;
end $$;
create function public.check_true(ok boolean, label text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'FAIL %', label; end if; raise notice 'PASS %', label; end $$;

insert into auth.users (id, email) values
 ('00000000-0000-0000-0000-00000000000a','admin@test.ng'),
 ('00000000-0000-0000-0000-00000000000b','buyer@test.ng'),
 ('00000000-0000-0000-0000-00000000000c','other@test.ng');
insert into user_roles (user_id, role) values ('00000000-0000-0000-0000-00000000000a','admin');
insert into discount_codes (code, kind, value) values ('WELCOME10','percent',10);
select id as vid from product_variants v where exists (select 1 from products p where p.id=v.product_id and slug='sample-wooden-spoon-set') \gset
select jsonb_build_object('items', jsonb_build_array(jsonb_build_object('variant_id', :'vid', 'quantity', 2)),
  'customer_name','Test Buyer','phone','08000000000','email','buyer@test.ng','address','1 Test Road','city','Jos','state','Plateau',
  'payment_method','cod','discount_code','welcome10','user_id','00000000-0000-0000-0000-00000000000b') as payload \gset
select set_config('test.payload', :'payload', false), set_config('test.vid', :'vid', false) \g /dev/null

set role anon;
select check_true((select count(*) from products) = 4, 'public sees published products');
select check_true((select count(*) from discount_codes) = 0, 'public cannot list discount codes');
select expect_error('select place_order(current_setting(''test.payload'')::jsonb)', 'anon cannot call place_order');
select expect_error('select record_payment(''x'', 1)', 'anon cannot mark payments');
select expect_error('select dashboard_stats()', 'anon cannot read stats');
select expect_error('select count(*) from orders', 'anon cannot read orders');
select expect_error('insert into products(category_id,name,slug,price) select id,''Hack'',''hack'',1 from categories limit 1', 'anon cannot add products');
insert into newsletter_subscribers(email) values ('a@b.co');
select check_true((select count(*) from newsletter_subscribers) = 0, 'subscriber list is private');
reset role;

insert into carts (user_id) values ('00000000-0000-0000-0000-00000000000b');
insert into cart_items (cart_id, variant_id, quantity) select id, :'vid', 2 from carts;
set role service_role;
select place_order(current_setting('test.payload')::jsonb) as placed \gset
reset role;
select check_true((select quantity from inventory where variant_id = :'vid') = 8, 'stock reduced on order');
select check_true((select count(*) from cart_items) = 0, 'saved cart emptied after order');
select check_true((select total from orders) = 8100, 'server computes price and discount (9000 - 10%)');
select check_true((select used_count from discount_codes) = 1, 'discount use counted');
set role service_role;
select expect_error(format('select place_order(jsonb_set(%L::jsonb, ''{items,0,quantity}'', ''40''))', :'payload'), 'cannot oversell');
select expect_error(format('select place_order(jsonb_set(%L::jsonb, ''{items,0,quantity}'', ''-3''))', :'payload'), 'negative quantity rejected');
select expect_error(format('select place_order(jsonb_set(%L::jsonb, ''{payment_method}'', ''"paystack"''))', :'payload'), 'disabled payment method rejected');
reset role;

set role authenticated;
set test.uid = '00000000-0000-0000-0000-00000000000b';
select check_true((select count(id) from orders) = 1, 'buyer sees own order');
select expect_error('select admin_note from orders', 'buyer cannot read admin notes');
select expect_error('update orders set payment_status = ''paid''', 'buyer cannot edit orders');
select expect_error('insert into user_roles(user_id,role) values (auth.uid(),''admin'')', 'buyer cannot self-promote');
select expect_error('select admin_update_order((select id from orders),''delivered'',''paid'',null,null,null)', 'buyer cannot use admin update');
select expect_error('insert into customer_reviews(user_id,author_name,rating,comment,is_approved) values (auth.uid(),''Me'',5,''great'',true)', 'buyer cannot self-approve review');
set test.uid = '00000000-0000-0000-0000-00000000000c';
select check_true((select count(id) from orders) = 0, 'another customer sees no orders');
select check_true((select count(*) from profiles) = 1, 'customer sees only own profile');
set test.uid = '00000000-0000-0000-0000-00000000000a';
select check_true((select count(id) from orders) = 1, 'admin sees all orders');
select check_true((dashboard_stats()->>'orders')::int = 1, 'admin dashboard works');
select admin_update_order((select id from orders),'cancelled','unpaid',null,null,null);
select expect_error('select admin_update_order((select id from orders),''pending'',''unpaid'',null,null,null)', 'cancelled order cannot reopen');
reset role;
select check_true((select quantity from inventory where variant_id = :'vid') = 10, 'cancel restores stock');
select check_true((select used_count from discount_codes) = 0, 'cancel frees discount use');

update site_settings set paystack_enabled = true;
set role service_role;
select place_order(jsonb_set(:'payload'::jsonb, '{payment_method}', '"paystack"'))->>'reference' as ref \gset
select expect_error(format('select record_payment(%L, 1)', :'ref'), 'underpayment rejected');
select record_payment(:'ref', 8100) \g /dev/null
select record_payment(:'ref', 8100) \g /dev/null
reset role;
select check_true((select status = 'confirmed' and payment_status = 'paid' from orders where payment_method='paystack'), 'verified payment confirms order (idempotent)');

set role service_role;
select place_order(jsonb_set(:'payload'::jsonb, '{payment_method}', '"paystack"'))->>'id' as stale \gset
reset role;
update orders set created_at = now() - interval '3 hours' where id = :'stale';
select release_expired_orders() \g /dev/null
select check_true((select status from orders where id = :'stale') = 'cancelled' and (select quantity from inventory where variant_id = :'vid') = 8, 'unpaid online order releases stock');
