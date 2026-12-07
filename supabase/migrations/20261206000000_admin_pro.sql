-- EsencialesCol: contenido editable de la página y combos. Se ejecuta una sola vez en Supabase → SQL Editor.
begin;

-- Textos de la página que el admin edita sin tocar código. Una fila por sección (store, home, about, legal, promotions)
create table public.site_settings (
  key text primary key check (key in ('store', 'home', 'about', 'legal', 'promotions')),
  value jsonb not null default '{}' check (jsonb_typeof(value) = 'object'),
  updated_at timestamptz not null default now()
);

-- Solo el servidor (clave secreta) lee y escribe; el público nunca accede directo
alter table public.site_settings enable row level security;
revoke all on public.site_settings from anon, authenticated;

-- Combos: ids de los productos que incluye. Un producto con esta lista vacía es un producto normal
alter table public.products
  add column combo_items jsonb not null default '[]' check (jsonb_typeof(combo_items) = 'array');

-- Las estadísticas y los filtros de pedidos buscan por rango de fechas
create index orders_created_idx on public.orders (created_at);

-- Igual que la versión anterior, ahora guardando también combo_items
create or replace function public.save_product(p_id bigint, p_product jsonb, p_variants jsonb)
returns bigint language plpgsql set search_path = public as $$
declare
  v_id bigint;
  v_variant jsonb;
  v_variant_id bigint;
  v_position integer := 0;
  v_keep bigint[] := '{}';
begin
  if p_id is null then
    insert into products (slug, title, category, price, compare_at_price, suggested_price, price_tiers, short_description,
      how_to_use, specs, warranty, video_url, tags, images, is_active, is_featured, is_new, combo_items)
    values (p_product->>'slug', p_product->>'title', p_product->>'category', (p_product->>'price')::integer,
      (p_product->>'compare_at_price')::integer, (p_product->>'suggested_price')::integer, p_product->'price_tiers',
      p_product->>'short_description', p_product->>'how_to_use', p_product->>'specs', p_product->>'warranty',
      p_product->>'video_url', p_product->>'tags', p_product->'images', (p_product->>'is_active')::boolean,
      (p_product->>'is_featured')::boolean, (p_product->>'is_new')::boolean, coalesce(p_product->'combo_items', '[]'))
    returning id into v_id;
  else
    -- El slug no cambia al editar para que los links ya compartidos sigan funcionando
    update products set title = p_product->>'title', category = p_product->>'category',
      price = (p_product->>'price')::integer, compare_at_price = (p_product->>'compare_at_price')::integer,
      suggested_price = (p_product->>'suggested_price')::integer, price_tiers = p_product->'price_tiers',
      short_description = p_product->>'short_description', how_to_use = p_product->>'how_to_use',
      specs = p_product->>'specs', warranty = p_product->>'warranty', video_url = p_product->>'video_url',
      tags = p_product->>'tags', images = p_product->'images', is_active = (p_product->>'is_active')::boolean,
      is_featured = (p_product->>'is_featured')::boolean, is_new = (p_product->>'is_new')::boolean,
      combo_items = coalesce(p_product->'combo_items', '[]'), updated_at = now()
    where products.id = p_id
    returning products.id into v_id;
    if v_id is null then raise exception 'product % not found', p_id; end if;
  end if;

  for v_variant in select * from jsonb_array_elements(p_variants) loop
    v_variant_id := (v_variant->>'id')::bigint;
    if v_variant_id is not null and exists (select 1 from variants where variants.id = v_variant_id and product_id = v_id) then
      update variants set color_name = v_variant->>'color_name', color_hex = v_variant->>'color_hex',
        image_key = v_variant->>'image_key', stock = (v_variant->>'stock')::integer, position = v_position
      where variants.id = v_variant_id;
    else
      insert into variants (product_id, color_name, color_hex, image_key, stock, position)
      values (v_id, v_variant->>'color_name', v_variant->>'color_hex', v_variant->>'image_key',
        (v_variant->>'stock')::integer, v_position)
      returning variants.id into v_variant_id;
    end if;
    v_keep := v_keep || v_variant_id;
    v_position := v_position + 1;
  end loop;

  delete from variants where product_id = v_id and not (variants.id = any (v_keep));
  return v_id;
end;
$$;

revoke execute on function public.save_product from public, anon, authenticated;

commit;
