-- Isolated step three: staff queue only. No order intake, billing or stock writes.
create table public.app_orders (
  id uuid primary key default gen_random_uuid(),
  order_no text not null unique check (char_length(order_no) between 1 and 64),
  branch_id uuid not null references public.branches(id) on delete restrict,
  fulfillment text not null check (fulfillment in ('delivery', 'pickup')),
  status text not null default 'new' check (status = 'new'),
  created_at timestamptz not null default now()
);
create index app_orders_branch_queue on public.app_orders (branch_id, created_at desc, id desc);
alter table public.app_orders enable row level security;
revoke all on public.app_orders from public, anon, authenticated, service_role;
grant select on public.app_orders to authenticated;
create policy app_orders_read_own_branch on public.app_orders for select to authenticated
  using (
    (select public.is_approved(auth.uid()))
    and branch_id = (select public.current_branch(auth.uid()))
  );
