-- OPTIONAL TEST DATA. Every item is labelled SAMPLE. Delete them in Admin > Products before launch.
with s(cat, name, slug, price, was, featured) as (values
  ('dresses','SAMPLE - Ankara Midi Dress','sample-ankara-midi-dress',18500,22000,true),
  ('tops-shirts','SAMPLE - Linen Wrap Top','sample-linen-wrap-top',8500,null,true),
  ('kitchen-utensils','SAMPLE - Wooden Spoon Set','sample-wooden-spoon-set',4500,null,true),
  ('storage-organisation','SAMPLE - Food Storage Set','sample-food-storage-set',7800,9500,false)
), p as (
  insert into products (category_id, name, slug, description, price, compare_at_price, is_published, is_featured)
  select c.id, s.name, s.slug, 'Sample product for testing only. Not for sale.', s.price, s.was::numeric, true, s.featured
  from s join categories c on c.slug = s.cat returning id, slug
)
insert into product_variants (product_id, size, color)
select p.id, v.size, v.color from p join (values
  ('sample-ankara-midi-dress','M','Blue'), ('sample-ankara-midi-dress','L','Blue'),
  ('sample-linen-wrap-top','M','Cream'), ('sample-wooden-spoon-set',null,null), ('sample-food-storage-set',null,null)
) v(slug,size,color) on v.slug = p.slug;
update inventory set quantity = 10 where variant_id in
  (select v.id from product_variants v join products p on p.id = v.product_id where p.slug like 'sample-%');
