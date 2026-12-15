-- Lumi's Spark: tables, constraints, indexes
create extension if not exists pgcrypto;

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text check (char_length(full_name) <= 120),
  phone text check (char_length(phone) <= 30),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin','customer')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, role)
);

create table categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  section text not null check (section in ('fashion','kitchen')),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references categories(id) on delete restrict,
  name text not null check (char_length(name) between 2 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  description text not null default '',
  price numeric(12,2) not null check (price >= 0),
  compare_at_price numeric(12,2) check (compare_at_price is null or compare_at_price > price),
  is_published boolean not null default false,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on products (category_id);
create index on products (is_published, created_at desc);
create index on products (is_featured) where is_featured;

create table product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  url text not null,
  storage_path text,
  alt text,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on product_images (product_id, position);

create table product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  size text,
  color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index product_variants_unique on product_variants (product_id, coalesce(size,''), coalesce(color,''));

create table inventory (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null unique references product_variants(id) on delete cascade,
  quantity int not null default 0 check (quantity >= 0),
  low_stock_threshold int not null default 3 check (low_stock_threshold >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references carts(id) on delete cascade,
  variant_id uuid not null references product_variants(id) on delete cascade,
  quantity int not null check (quantity between 1 and 50),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cart_id, variant_id)
);

create table discount_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code)),
  kind text not null check (kind in ('percent','fixed')),
  value numeric(12,2) not null check (value > 0),
  min_order numeric(12,2) not null default 0,
  max_uses int check (max_uses > 0),
  used_count int not null default 0,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (kind <> 'percent' or value <= 100)
);

create sequence order_number_seq;

create table orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  tracking_token uuid not null default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  phone text not null,
  email text not null,
  address text not null,
  state text not null,
  city text not null,
  instructions text,
  status text not null default 'pending' check (status in ('pending','confirmed','processing','shipped','delivered','cancelled')),
  payment_method text not null check (payment_method in ('cod','paystack')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','paid','refunded')),
  subtotal numeric(12,2) not null,
  discount numeric(12,2) not null default 0,
  delivery_fee numeric(12,2) not null default 0,
  total numeric(12,2) not null check (total >= 0),
  discount_code text,
  courier text,
  tracking_note text,
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on orders (user_id, created_at desc);
create index on orders (status, created_at desc);
create index on orders (phone, created_at desc);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  variant_id uuid references product_variants(id) on delete set null,
  product_name text not null,
  size text,
  color text,
  unit_price numeric(12,2) not null,
  quantity int not null check (quantity > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on order_items (order_id);
create index on order_items (product_id);

create table payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  provider text not null check (provider in ('cod','paystack')),
  reference text not null unique,
  amount numeric(12,2) not null,
  status text not null default 'pending' check (status in ('pending','success','failed')),
  raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on payments (order_id);

create table addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'Home',
  full_name text not null,
  phone text not null,
  address text not null,
  city text not null,
  state text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on addresses (user_id);

create table customer_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null check (char_length(author_name) between 2 and 60),
  rating int not null check (rating between 1 and 5),
  comment text not null check (char_length(comment) between 3 and 800),
  is_approved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, user_id)
);
create index on customer_reviews (is_approved, created_at desc);

create table newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Extra tables needed by the brief: banners / Instagram gallery and the contact form
create table banners (
  id uuid primary key default gen_random_uuid(),
  placement text not null check (placement in ('hero','promo','instagram')),
  title text,
  subtitle text,
  image_url text,
  storage_path text,
  link text check (link is null or link ~ '^(/|https://)'),
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  contact text not null check (char_length(contact) between 5 and 200),
  message text not null check (char_length(message) between 5 and 2000),
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table site_settings (
  id int primary key default 1 check (id = 1),
  business_name text not null,
  owner_name text,
  tagline text,
  description text,
  address text,
  phone text,
  email text,
  instagram text,
  whatsapp_number text,
  hours text,
  announcement text,
  map_query text,
  delivery_fee numeric(12,2) not null default 0 check (delivery_fee >= 0),
  delivery_note text,
  cod_enabled boolean not null default true,
  paystack_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into site_settings (business_name, owner_name, tagline, description, address, phone, email, instagram, whatsapp_number, hours, map_query, delivery_note)
values ('Lumi''s Spark', 'Chidera', 'Lighting up your household',
 'Lumi''s Spark is a brand envisioned for the sole purpose of lighting up customers'' households through its fashion and lifestyle products, including Lumi Fashion Hub and Lumi Kitchen/Household Items.',
 'Rukuba Road, Plateau State, Nigeria', '+234 702 652 8521', 'preciousugwumba94@gmail.com', 'chidera_ugwumba',
 '2347026528521', '24 hours', 'Rukuba Road, Jos, Plateau State, Nigeria',
 'We will contact you to confirm delivery arrangements.');

insert into categories (name, slug, section, sort_order) values
 ('Women''s Clothing','womens-clothing','fashion',1), ('Dresses','dresses','fashion',2),
 ('Tops & Shirts','tops-shirts','fashion',3), ('Casual Wear','casual-wear','fashion',4),
 ('Fashion Accessories','fashion-accessories','fashion',5),
 ('Kitchen Utensils','kitchen-utensils','kitchen',1), ('Kitchen Appliances','kitchen-appliances','kitchen',2),
 ('Home Essentials','home-essentials','kitchen',3), ('Household Accessories','household-accessories','kitchen',4),
 ('Storage & Organisation','storage-organisation','kitchen',5), ('Lifestyle','lifestyle','kitchen',6);
