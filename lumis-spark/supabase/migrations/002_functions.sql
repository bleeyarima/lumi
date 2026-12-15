-- Server-side business logic. Prices, stock and totals are only ever computed here.
create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from user_roles where user_id = auth.uid() and role = 'admin')
$$;

create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function set_updated_at()', t);
  end loop;
end $$;

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name, phone)
  values (new.id, new.email, left(new.raw_user_meta_data->>'full_name',120), left(new.raw_user_meta_data->>'phone',30));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

create or replace function create_inventory() returns trigger
language plpgsql security definer set search_path = public as $$
begin insert into inventory (variant_id) values (new.id); return new; end $$;
create trigger variant_inventory after insert on product_variants for each row execute function create_inventory();

-- Authoritative price quote for a cart: p_items = [{"variant_id": "...", "quantity": 1}]
create or replace function quote_cart(p_items jsonb, p_code text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  r record; d discount_codes; s site_settings;
  lines jsonb := '[]'; errors jsonb := '[]';
  v_sub numeric(12,2) := 0; v_disc numeric(12,2) := 0; v_code text := nullif(upper(trim(p_code)), '');
begin
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 60 then
    return jsonb_build_object('errors', jsonb_build_array('Your cart is empty or too large.'), 'lines', '[]'::jsonb, 'total', 0);
  end if;
  select * into s from site_settings where id = 1;
  for r in
    select x.variant_id, x.quantity, p.id as product_id, p.name, p.price, v.size, v.color, i.quantity as stock
    from (select (e->>'variant_id')::uuid as variant_id, sum((e->>'quantity')::int)::int as quantity
            from jsonb_array_elements(p_items) e group by 1) x
    left join product_variants v on v.id = x.variant_id
    left join products p on p.id = v.product_id and p.is_published
    left join inventory i on i.variant_id = v.id
    order by x.variant_id
  loop
    if r.product_id is null then
      errors := errors || to_jsonb('An item in your cart is no longer available. Please remove it.'::text);
      continue;
    end if;
    if r.quantity is null or r.quantity < 1 or r.quantity > 50 then
      errors := errors || to_jsonb('Invalid quantity for ' || r.name);
      continue;
    end if;
    if r.quantity > r.stock then
      errors := errors || to_jsonb(format('Only %s left of %s', r.stock, r.name));
    end if;
    v_sub := v_sub + r.price * r.quantity;
    lines := lines || jsonb_build_object('variant_id', r.variant_id, 'product_id', r.product_id, 'name', r.name,
      'size', r.size, 'color', r.color, 'unit_price', r.price, 'quantity', r.quantity);
  end loop;

  if v_code is not null then
    select * into d from discount_codes where code = v_code and is_active
      and (expires_at is null or expires_at > now()) and (max_uses is null or used_count < max_uses);
    if d.id is null then
      errors := errors || to_jsonb('That discount code is not valid.'::text); v_code := null;
    elsif v_sub < d.min_order then
      errors := errors || to_jsonb(format('This code needs a minimum order of NGN %s.', d.min_order)); v_code := null;
    else
      v_disc := least(v_sub, case when d.kind = 'percent' then round(v_sub * d.value / 100, 2) else d.value end);
    end if;
  end if;

  return jsonb_build_object('lines', lines, 'errors', errors, 'subtotal', v_sub, 'discount', v_disc,
    'discount_code', v_code, 'delivery_fee', s.delivery_fee, 'total', v_sub - v_disc + s.delivery_fee);
end $$;

-- Cancel an order and put its stock back. Internal use only.
create or replace function cancel_order_internal(p_order uuid) returns void
language plpgsql security definer set search_path = public as $$
declare o orders;
begin
  select * into o from orders where id = p_order for update;
  if o.id is null or o.status = 'cancelled' then return; end if;
  update inventory i set quantity = i.quantity + x.q
    from (select variant_id, sum(quantity)::int q from order_items where order_id = p_order and variant_id is not null group by 1) x
    where i.variant_id = x.variant_id;
  if o.discount_code is not null then
    update discount_codes set used_count = greatest(used_count - 1, 0) where code = o.discount_code;
  end if;
  update orders set status = 'cancelled' where id = p_order;
end $$;

-- Free stock held by online orders that were never paid.
create or replace function release_expired_orders() returns void
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select id from orders where payment_method = 'paystack' and payment_status = 'unpaid'
    and status = 'pending' and created_at < now() - interval '2 hours' for update skip locked
  loop perform cancel_order_internal(r.id); end loop;
end $$;

create or replace function place_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  q jsonb; l jsonb; s site_settings; v_id uuid; v_num text; v_token uuid; v_ref text;
  v_method text := p->>'payment_method'; v_phone text := trim(p->>'phone');
begin
  perform release_expired_orders();
  select * into s from site_settings where id = 1;
  if v_method is null or (v_method = 'cod' and not s.cod_enabled) or (v_method = 'paystack' and not s.paystack_enabled)
     or v_method not in ('cod','paystack') then
    raise exception 'That payment method is not available.';
  end if;
  if coalesce(trim(p->>'customer_name'),'') = '' or coalesce(v_phone,'') = '' or coalesce(trim(p->>'email'),'') = ''
     or coalesce(trim(p->>'address'),'') = '' or coalesce(trim(p->>'city'),'') = '' or coalesce(trim(p->>'state'),'') = '' then
    raise exception 'Please complete all required delivery details.';
  end if;
  if (select count(*) from orders where phone = v_phone and status = 'pending' and payment_status = 'unpaid'
      and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many open orders for this phone number. Please contact us on WhatsApp.';
  end if;

  -- Lock stock rows in a stable order so two buyers cannot take the last item.
  perform 1 from inventory where variant_id in
    (select (e->>'variant_id')::uuid from jsonb_array_elements(p->'items') e) order by variant_id for update;
  if p->>'discount_code' is not null then
    perform 1 from discount_codes where code = upper(trim(p->>'discount_code')) for update;
  end if;

  q := quote_cart(p->'items', p->>'discount_code');
  if jsonb_array_length(q->'errors') > 0 then raise exception '%', q->'errors'->>0; end if;

  v_num := 'LS-' || to_char(now(), 'YYMMDD') || '-' || lpad(nextval('order_number_seq')::text, 5, '0');
  insert into orders (order_number, user_id, customer_name, phone, email, address, state, city, instructions,
      payment_method, subtotal, discount, delivery_fee, total, discount_code)
  values (v_num, nullif(p->>'user_id','')::uuid, left(trim(p->>'customer_name'),120), left(v_phone,30), left(trim(p->>'email'),200),
      left(trim(p->>'address'),500), left(trim(p->>'state'),60), left(trim(p->>'city'),80), left(p->>'instructions',500),
      v_method, (q->>'subtotal')::numeric, (q->>'discount')::numeric, (q->>'delivery_fee')::numeric,
      (q->>'total')::numeric, q->>'discount_code')
  returning id, tracking_token into v_id, v_token;

  for l in select * from jsonb_array_elements(q->'lines') loop
    insert into order_items (order_id, product_id, variant_id, product_name, size, color, unit_price, quantity)
    values (v_id, (l->>'product_id')::uuid, (l->>'variant_id')::uuid, l->>'name', l->>'size', l->>'color',
      (l->>'unit_price')::numeric, (l->>'quantity')::int);
    update inventory set quantity = quantity - (l->>'quantity')::int where variant_id = (l->>'variant_id')::uuid;
  end loop;

  if q->>'discount_code' is not null then
    update discount_codes set used_count = used_count + 1 where code = q->>'discount_code';
  end if;
  v_ref := v_num || '-' || substr(replace(gen_random_uuid()::text,'-',''),1,8);
  insert into payments (order_id, provider, reference, amount) values (v_id, v_method, v_ref, (q->>'total')::numeric);

  -- Empty the signed-in customer's saved cart so ordered items do not reappear.
  delete from cart_items where cart_id in (select id from carts where user_id = nullif(p->>'user_id','')::uuid);

  return jsonb_build_object('id', v_id, 'order_number', v_num, 'token', v_token, 'reference', v_ref, 'total', (q->>'total')::numeric);
end $$;

-- Call only after Paystack has verified the transaction on the server.
create or replace function record_payment(p_reference text, p_amount numeric, p_raw jsonb default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare pay payments; o orders;
begin
  select * into pay from payments where reference = p_reference and provider = 'paystack' for update;
  if pay.id is null then raise exception 'Unknown payment reference'; end if;
  if pay.status = 'success' then return pay.order_id; end if;
  if p_amount < pay.amount then raise exception 'Amount paid is less than the order total'; end if;
  update payments set status = 'success', raw = p_raw where id = pay.id;
  select * into o from orders where id = pay.order_id for update;
  if o.status = 'cancelled' then
    update orders set payment_status = 'paid',
      admin_note = 'PAID AFTER CANCELLATION: refund the customer or fulfil manually.' where id = o.id;
  elsif o.payment_status = 'paid' then
    update orders set admin_note = 'PAID TWICE: check Paystack and refund the extra payment.' where id = o.id;
  else
    update orders set payment_status = 'paid', status = case when status = 'pending' then 'confirmed' else status end where id = o.id;
  end if;
  return o.id;
end $$;

create or replace function admin_update_order(p_order uuid, p_status text, p_payment_status text,
  p_courier text, p_tracking_note text, p_admin_note text) returns void
language plpgsql security definer set search_path = public as $$
declare o orders;
begin
  if not is_admin() then raise exception 'Not authorised'; end if;
  select * into o from orders where id = p_order for update;
  if o.id is null then raise exception 'Order not found'; end if;
  if o.status = 'cancelled' and p_status <> 'cancelled' then
    raise exception 'A cancelled order cannot be reopened. Ask the customer to order again.';
  end if;
  if p_status = 'cancelled' then perform cancel_order_internal(p_order); end if;
  update orders set status = p_status, payment_status = p_payment_status, courier = p_courier,
    tracking_note = p_tracking_note, admin_note = p_admin_note where id = p_order;
end $$;

create or replace function best_sellers(p_limit int default 4) returns setof uuid
language sql stable security definer set search_path = public as $$
  select oi.product_id from order_items oi
  join orders o on o.id = oi.order_id join products p on p.id = oi.product_id and p.is_published
  where o.status <> 'cancelled' and (o.payment_status = 'paid' or o.status = 'delivered')
  group by oi.product_id order by sum(oi.quantity) desc limit least(p_limit, 12)
$$;

create or replace function dashboard_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Not authorised'; end if;
  return jsonb_build_object(
    'sales', (select coalesce(sum(total),0) from orders where payment_status = 'paid' and status <> 'cancelled'),
    'orders', (select count(*) from orders),
    'customers', (select count(*) from profiles p where not exists (select 1 from user_roles r where r.user_id = p.id and r.role = 'admin')),
    'products', (select count(*) from products),
    'low_stock', (select coalesce(jsonb_agg(t), '[]') from (
        select p.id, p.name, v.size, v.color, i.quantity from inventory i
        join product_variants v on v.id = i.variant_id join products p on p.id = v.product_id
        where i.quantity <= i.low_stock_threshold order by i.quantity limit 20) t),
    'daily', (select jsonb_agg(t order by t.day) from (
        select d::date as day, coalesce(sum(o.total),0) as total
        from generate_series((now() at time zone 'Africa/Lagos')::date - 13, (now() at time zone 'Africa/Lagos')::date, '1 day') d
        left join orders o on (o.created_at at time zone 'Africa/Lagos')::date = d::date
          and o.payment_status = 'paid' and o.status <> 'cancelled'
        group by d) t));
end $$;

-- Lock down functions: Postgres lets everyone execute new functions unless revoked.
revoke execute on function quote_cart(jsonb,text), place_order(jsonb), record_payment(text,numeric,jsonb),
  cancel_order_internal(uuid), release_expired_orders(), handle_new_user(), create_inventory()
  from public, anon, authenticated;
grant execute on function quote_cart(jsonb,text), place_order(jsonb), record_payment(text,numeric,jsonb),
  release_expired_orders() to service_role;
revoke execute on function admin_update_order(uuid,text,text,text,text,text), dashboard_stats() from public, anon;
grant execute on function admin_update_order(uuid,text,text,text,text,text), dashboard_stats() to authenticated;
grant execute on function is_admin(), best_sellers(int) to anon, authenticated;
