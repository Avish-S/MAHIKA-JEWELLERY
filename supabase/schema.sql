-- Mahika Jewellery - Supabase schema
--
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> Run.
-- It is idempotent, so re-running it is safe.
--
-- Design: one table per collection, each holding the document in `data` jsonb.
-- The domain model is document-oriented (a product carries nested images,
-- variants and attributes), so this maps 1:1 and nothing above the data adapter
-- changes. `version` powers optimistic-concurrency transactions, which is what
-- keeps concurrent checkouts from overselling stock.

-- One table shape, applied to every collection.
do $$
declare
  t text;
  tables text[] := array[
    'users',
    'products',
    'categories',
    'collections',
    'filter_groups',
    'filter_options',
    'orders',
    'coupons',
    'reviews',
    'returns',
    'notifications',
    'settings',
    'homepage_sections',
    'navigation',
    'media',
    'audit_logs',
    'warehouses',
    'inventory_logs'
  ];
begin
  foreach t in array tables loop
    execute format($f$
      create table if not exists public.%I (
        id          text primary key,
        data        jsonb       not null default '{}'::jsonb,
        version     bigint      not null default 1,
        created_at  timestamptz not null default now(),
        updated_at  timestamptz not null default now()
      );
    $f$, t);

    -- Deny-all by default: RLS on with no policies means anon and authenticated
    -- clients can read/write nothing. The server uses the service_role key,
    -- which bypasses RLS by design. This mirrors the previous deny-all
    -- Firestore rules - all access is server-authoritative.
    execute format('alter table public.%I enable row level security;', t);

    -- GIN index on the document so jsonb predicates stay fast as data grows.
    execute format(
      'create index if not exists %I on public.%I using gin (data jsonb_path_ops);',
      t || '_data_gin', t
    );

    execute format(
      'create index if not exists %I on public.%I (updated_at desc);',
      t || '_updated_at_idx', t
    );
  end loop;
end $$;

-- Privileges.
--
-- The server talks to Postgres as `service_role`, so it needs table grants.
-- RLS is still enabled above; service_role bypasses it by design, which is what
-- makes every read and write server-authoritative.
--
-- `anon` and `authenticated` are deliberately granted NOTHING. RLS alone would
-- already deny them, but withholding the grant means they cannot even see the
-- tables - defense in depth. The browser only ever uses Supabase for sign-in.
grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

-- Same treatment for anything created later.
alter default privileges in schema public
  grant all on tables to service_role;
alter default privileges in schema public
  grant all on sequences to service_role;

-- Hot-path indexes for the collections we filter and sort most.
create index if not exists products_status_idx
  on public.products ((data ->> 'status'));
create index if not exists products_category_idx
  on public.products ((data ->> 'categoryId'));
create index if not exists products_slug_idx
  on public.products ((data ->> 'slug'));
create index if not exists orders_number_idx
  on public.orders ((data ->> 'orderNumber'));
create index if not exists orders_email_idx
  on public.orders ((data ->> 'email'));
create index if not exists orders_created_idx
  on public.orders ((data ->> 'createdAt') desc);
create index if not exists users_email_idx
  on public.users ((data ->> 'email'));
create index if not exists reviews_product_idx
  on public.reviews ((data ->> 'productId'));
create index if not exists inventory_logs_product_idx
  on public.inventory_logs ((data ->> 'productId'));
create index if not exists inventory_logs_at_idx
  on public.inventory_logs ((data ->> 'at') desc);

-- Media bucket for admin uploads: public read, writes only via service_role.
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

-- Public read policy for the media bucket. Created only if absent, because
-- storage.objects policies cannot use `create policy if not exists`.
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'Public read for media'
  ) then
    create policy "Public read for media"
      on storage.objects for select
      using (bucket_id = 'media');
  end if;
end $$;

-- Tell PostgREST to pick up the new tables and privileges immediately.
notify pgrst, 'reload schema';
