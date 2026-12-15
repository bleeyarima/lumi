-- Explicit API access (do not rely on project defaults). Row Level Security below decides which rows.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role;
grant usage, select on all sequences in schema public to service_role;

-- Row Level Security
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy admin_all on public.%I for all to authenticated using (is_admin()) with check (is_admin())', t);
  end loop;
end $$;
-- Orders, items and payments change only through server functions, even for admins.
drop policy admin_all on orders;
drop policy admin_all on order_items;
drop policy admin_all on payments;
create policy admin_read on orders for select to authenticated using (is_admin());
create policy admin_read on order_items for select to authenticated using (is_admin());
create policy admin_read on payments for select to authenticated using (is_admin());

create policy public_read on categories for select using (true);
create policy public_read on site_settings for select using (true);
create policy public_read on banners for select using (is_active);
create policy public_read on products for select using (is_published);
create policy public_read on product_images for select using (exists (select 1 from products p where p.id = product_id and p.is_published));
create policy public_read on product_variants for select using (exists (select 1 from products p where p.id = product_id and p.is_published));
create policy public_read on inventory for select using (exists (
  select 1 from product_variants v join products p on p.id = v.product_id where v.id = variant_id and p.is_published));
create policy public_read on customer_reviews for select using (is_approved);

create policy own_read on profiles for select to authenticated using (id = auth.uid());
create policy own_update on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke update on profiles from anon, authenticated;
grant update (full_name, phone) on profiles to authenticated;

create policy own_read on user_roles for select to authenticated using (user_id = auth.uid());
create policy own_read on orders for select to authenticated using (user_id = auth.uid());
create policy own_read on order_items for select to authenticated using (exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));
create policy own_read on payments for select to authenticated using (exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));
revoke insert, update, delete on orders, order_items, payments from anon, authenticated;
-- Internal notes must not reach customers: they read orders through this column list.
revoke select on orders from anon, authenticated;
grant select (id, order_number, user_id, customer_name, phone, email, address, state, city, instructions, status,
  payment_method, payment_status, subtotal, discount, delivery_fee, total, discount_code, courier, tracking_note,
  created_at, updated_at) on orders to authenticated;
revoke select on payments from anon, authenticated;
grant select (id, order_id, provider, reference, amount, status, created_at) on payments to authenticated;

create policy own_all on addresses for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_all on carts for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_all on cart_items for all to authenticated
  using (exists (select 1 from carts c where c.id = cart_id and c.user_id = auth.uid()))
  with check (exists (select 1 from carts c where c.id = cart_id and c.user_id = auth.uid()));

create policy own_read on customer_reviews for select to authenticated using (user_id = auth.uid());
create policy own_insert on customer_reviews for insert to authenticated with check (user_id = auth.uid() and not is_approved);
create policy anyone_insert on newsletter_subscribers for insert to anon, authenticated with check (true);
create policy anyone_insert on contact_messages for insert to anon, authenticated with check (not is_read);

-- Storage: public product/banner images, admin-only writes
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy "admin manages product images" on storage.objects for all to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());
