insert into public.departments (name) values
  ('Tecnologia da Informação'),
  ('Administrativo'),
  ('Financeiro')
on conflict (name) do nothing;

insert into public.asset_categories (name) values
  ('Informática'),
  ('Equipamentos')
on conflict (name) do nothing;

insert into public.stock_categories (name) values
  ('Material de escritório'),
  ('Informática')
on conflict (name) do nothing;

insert into public.stock_items (name, category_id, quantity, minimum)
select 'Papel A4', id, 320, 100 from public.stock_categories where name = 'Material de escritório'
on conflict (name) do update set quantity = excluded.quantity, minimum = excluded.minimum;

insert into public.stock_items (name, category_id, quantity, minimum)
select 'Caneta azul', id, 42, 50 from public.stock_categories where name = 'Material de escritório'
on conflict (name) do update set quantity = excluded.quantity, minimum = excluded.minimum;

insert into public.stock_items (name, category_id, quantity, minimum)
select 'Mouse USB', id, 87, 30 from public.stock_categories where name = 'Informática'
on conflict (name) do update set quantity = excluded.quantity, minimum = excluded.minimum;

insert into public.assets (code, description, category_id, status, condition, registered_at)
select 'PT-0001', 'Notebook Dell Latitude', id, 'Disponível', 'Bom', '2026-08-25'
from public.asset_categories where name = 'Informática'
on conflict (code) do update set
  description = excluded.description,
  status = excluded.status,
  condition = excluded.condition,
  registered_at = excluded.registered_at;

insert into public.assets (code, description, category_id, status, condition, registered_at)
select 'PT-0002', 'Monitor 24"', id, 'Disponível', 'Bom', '2026-08-25'
from public.asset_categories where name = 'Informática'
on conflict (code) do update set
  description = excluded.description,
  status = excluded.status,
  condition = excluded.condition,
  registered_at = excluded.registered_at;

insert into public.assets (code, description, category_id, status, condition, registered_at)
select 'PT-0003', 'Impressora HP', id, 'Manutenção', 'Regular', '2026-08-25'
from public.asset_categories where name = 'Equipamentos'
on conflict (code) do update set
  description = excluded.description,
  status = excluded.status,
  condition = excluded.condition,
  registered_at = excluded.registered_at;

insert into public.assets (code, description, category_id, status, condition, registered_at)
select 'PT-0004', 'Computador Desktop', id, 'Manutenção', 'Necessita manutenção', '2026-08-25'
from public.asset_categories where name = 'Informática'
on conflict (code) do update set
  description = excluded.description,
  status = excluded.status,
  condition = excluded.condition,
  registered_at = excluded.registered_at;

insert into public.assets (code, description, category_id, status, condition, registered_at)
select 'PT-0108', 'Notebook Lenovo ThinkPad', id, 'Cautelado', 'Bom', '2026-08-12'
from public.asset_categories where name = 'Informática'
on conflict (code) do update set description = excluded.description, status = excluded.status, condition = excluded.condition, registered_at = excluded.registered_at;

insert into public.assets (code, description, category_id, status, condition, registered_at)
select 'PT-0114', 'Monitor Dell 24"', id, 'Cautelado', 'Bom', '2026-08-12'
from public.asset_categories where name = 'Informática'
on conflict (code) do update set description = excluded.description, status = excluded.status, condition = excluded.condition, registered_at = excluded.registered_at;

insert into public.assets (code, description, category_id, status, condition, registered_at)
select 'PT-0121', 'Teclado Logitech', id, 'Cautelado', 'Bom', '2026-08-12'
from public.asset_categories where name = 'Informática'
on conflict (code) do update set description = excluded.description, status = excluded.status, condition = excluded.condition, registered_at = excluded.registered_at;

insert into public.assets (code, description, category_id, status, condition, registered_at)
select 'PT-0122', 'Mouse Logitech', id, 'Cautelado', 'Bom', '2026-08-12'
from public.asset_categories where name = 'Informática'
on conflict (code) do update set description = excluded.description, status = excluded.status, condition = excluded.condition, registered_at = excluded.registered_at;

insert into public.assets (code, description, category_id, status, condition, registered_at)
select 'PT-0130', 'Notebook Dell Latitude', id, 'Cautelado', 'Bom', '2026-08-15'
from public.asset_categories where name = 'Informática'
on conflict (code) do update set description = excluded.description, status = excluded.status, condition = excluded.condition, registered_at = excluded.registered_at;

insert into public.assets (code, description, category_id, status, condition, registered_at)
select 'PT-0134', 'Webcam Logitech', id, 'Cautelado', 'Bom', '2026-08-20'
from public.asset_categories where name = 'Equipamentos'
on conflict (code) do update set description = excluded.description, status = excluded.status, condition = excluded.condition, registered_at = excluded.registered_at;

insert into public.assets (code, description, category_id, status, condition, registered_at)
select 'PT-0140', 'Headset profissional', id, 'Cautelado', 'Bom', '2026-08-20'
from public.asset_categories where name = 'Equipamentos'
on conflict (code) do update set description = excluded.description, status = excluded.status, condition = excluded.condition, registered_at = excluded.registered_at;

insert into public.assets (code, description, category_id, status, condition, registered_at)
select 'PT-0148', 'Monitor LG 27"', id, 'Cautelado', 'Bom', '2026-08-25'
from public.asset_categories where name = 'Informática'
on conflict (code) do update set description = excluded.description, status = excluded.status, condition = excluded.condition, registered_at = excluded.registered_at;

