-- Permite que clientes consultem somente bens e movimentações associados ao próprio perfil.

create index if not exists assets_responsible_id_idx
  on public.assets (responsible_id);
create index if not exists asset_movements_from_responsible_id_idx
  on public.asset_movements (from_responsible_id);
create index if not exists asset_movements_to_responsible_id_idx
  on public.asset_movements (to_responsible_id);

drop policy if exists "clients read related assets" on public.assets;
drop policy if exists "clients read categories for related assets" on public.asset_categories;
drop policy if exists "clients read own asset movements" on public.asset_movements;

create policy "clients read related assets" on public.assets
  for select to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.active = true
        and p.role = 'client'
    )
    and (
      responsible_id = auth.uid()
      or exists (
        select 1
        from public.asset_movements m
        where m.asset_id = assets.id
          and (m.from_responsible_id = auth.uid() or m.to_responsible_id = auth.uid())
      )
    )
  );

create policy "clients read categories for related assets" on public.asset_categories
  for select to authenticated
  using (
    exists (
      select 1
      from public.assets a
      where a.category_id = asset_categories.id
    )
  );

create policy "clients read own asset movements" on public.asset_movements
  for select to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.active = true
        and p.role = 'client'
    )
    and (from_responsible_id = auth.uid() or to_responsible_id = auth.uid())
  );
