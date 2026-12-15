-- LOCAL TESTING ONLY: imitates the parts of Supabase the migrations rely on. Never run on Supabase.
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create schema storage;
create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true),'')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit int, allowed_mime_types text[]);
create table storage.objects (id serial, bucket_id text); alter table storage.objects enable row level security;
grant usage on schema public, auth to anon, authenticated, service_role;
