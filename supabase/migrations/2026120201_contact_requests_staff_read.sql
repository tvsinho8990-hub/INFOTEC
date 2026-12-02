alter table public.contact_requests enable row level security;

drop policy if exists "staff read contact requests" on public.contact_requests;
create policy "staff read contact requests" on public.contact_requests
  for select using (public.is_staff());

revoke select on public.contact_requests from public, anon;
grant select on public.contact_requests to authenticated;
