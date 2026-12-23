import { readFile } from 'node:fs/promises';
import { parse } from 'csv-parse/sync';
import { studioProducts } from '../src/studio/products.js';

const merchant = 'Studio Import';
const stores = { DealPoint: 'https://studio.invalid/', [merchant]: 'https://import.invalid/' };
const products = studioProducts(code => code);
const categories = new Set(products.map(p => p.category));
const sizes = new Set(products.flatMap(p => [...p.sizes, ...p.soldOut]));
const columns = 'external_id,brand,model,category,gender,color,image,price,old_price,currency,sizes,sold_out';
const images = new Set(products.map(p => p.image));
const colors = new Set(products.map(p => p.color));

export async function initialize(db) {
  const sql = await readFile(new URL('./001_catalog.sql', import.meta.url), 'utf8');
  await db.transaction(async tx => {
    await tx.exec(sql);
    for (const [name, url] of Object.entries(stores)) {
      await tx.query('insert into dealhub.stores values ($1,$2) on conflict (name) do update set homepage=$2', [name, url]);
    }
  });
  const result = await db.query('select 1 from dealhub.products limit 1');
  if (!result.rows.length) await seed(db);
  return !result.rows.length;
}

function check(valid, field) {
  if (!valid) throw new Error('Invalid demo CSV: ' + field);
}

function cents(value) {
  check(/^\d{1,7}(\.\d{1,2})?$/.test(value) && Number(value) > 0, 'price');
  return Math.round(Number(value) * 100);
}

function split(value) {
  return value ? value.split('|').map(s => s.trim()) : [];
}

// This is a complete, synthetic store snapshot in our test format.
export function parseDemo(csv) {
  const rows = parse(csv, { bom: true, skip_empty_lines: true, trim: true,
    columns(header) {
      check(header.length === columns.split(',').length && header.join(',') === columns, 'header');
      return header;
    },
  });
  check(rows.length > 0, 'empty snapshot');
  const unique = new Map();
  for (const row of rows) {
    const externalId = row.external_id;
    check(/^[A-Za-z0-9_-]{1,80}$/.test(externalId), 'external_id');
    const brand = row.brand.normalize('NFC').replace(/\s+/g, ' ').trim();
    const category = row.category.toLowerCase();
    check(brand.length && brand.length <= 80 && row.model && row.model.length <= 120, 'name');
    check(categories.has(category) && ['women', 'men', 'unisex'].includes(row.gender), 'category or gender');
    check(colors.has(row.color) && images.has(row.image), 'color or image');
    const available = split(row.sizes);
    const soldOut = split(row.sold_out);
    const all = [...available, ...soldOut];
    check(all.every(s => sizes.has(s)) && new Set(all).size === all.length, 'sizes');
    const price = cents(row.price);
    const oldPrice = cents(row.old_price);
    check(row.currency === 'EUR' && price <= oldPrice, 'currency or original price');
    const item = {
      id: 'import--' + externalId, externalId, store: merchant,
      brand, model: row.model, category, gender: row.gender, color: row.color, image: row.image,
      price, oldPrice, sizes: available, soldOut,
    };
    const previous = unique.get(externalId);
    check(!previous || JSON.stringify(previous) === JSON.stringify(item), 'conflicting duplicate');
    unique.set(externalId, item);
  }
  return [...unique.values()];
}

async function save(tx, p, position, expires) {
  const key = p.brand.toLowerCase();
  await tx.query('insert into dealhub.brands (key,name) values ($1,$2) on conflict (key) do nothing', [key, p.brand]);
  const { rows } = await tx.query(`
    insert into dealhub.products (id,store,external_id,brand_key,model,category,gender,color,image,
      gallery,price_cents,old_price_cents,position,expires_at)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,case when $14 then now() + interval '24 hours' end)
    on conflict (store,external_id) do update set
      brand_key=excluded.brand_key, model=excluded.model, category=excluded.category,
      gender=excluded.gender, color=excluded.color, image=excluded.image, gallery=excluded.gallery,
      price_cents=excluded.price_cents, old_price_cents=excluded.old_price_cents,
      checked_at=now(), expires_at=excluded.expires_at, listed=true
    returning id`, [p.id, p.store, p.externalId, key, p.model, p.category, p.gender, p.color,
      p.image, p.gallery ?? null, p.price, p.oldPrice, position, expires]);
  const id = rows[0].id;
  await tx.query('delete from dealhub.product_variants where product_id=$1', [id]);
  await tx.query(`insert into dealhub.product_variants (product_id,size,available,position)
    select $1, size, pos <= $3, pos from unnest($2::text[]) with ordinality as v(size,pos)`,
    [id, [...p.sizes, ...(p.soldOut || [])], p.sizes.length]);
}

async function snapshot(db, source, readItems, store) {
  try {
    const items = await readItems();
    await db.transaction(async tx => {
      // Only a valid full snapshot may withdraw absent offers, and only for its own store.
      if (store) await tx.query('update dealhub.products set listed=false where store=$1', [store]);
      else await tx.query('update dealhub.products set listed=false');
      for (const [index, item] of items.entries()) await save(tx, item, index, Boolean(store));
      await tx.query('insert into dealhub.scraper_logs (source,imported) values ($1,$2)', [source, items.length]);
    });
    return items.length;
  } catch (error) {
    // Don't persist raw rows, file paths or URLs in logs.
    await db.query('insert into dealhub.scraper_logs (source,error_code) values ($1,$2)',
      [source, error.code || 'INVALID_SNAPSHOT']);
    throw error;
  }
}

export function seed(db) {
  return snapshot(db, 'demo-seed', () => products.map(p => ({
    ...p, externalId: p.id, price: cents(String(p.price)), oldPrice: cents(String(p.oldPrice)),
  })));
}

export function importDemo(db, readCsv) {
  return snapshot(db, 'studio-demo', async () => parseDemo(await readCsv()), merchant);
}

export async function getCatalog(db) {
  const { rows } = await db.query(`
    select p.*, h.history
    from dealhub.catalog p
    cross join lateral (
      select json_agg(json_build_array(floor(extract(epoch from observed_at) * 1000), price_cents)
        order by observed_at, id) as history
      from dealhub.price_history
      where product_id = p.id and observed_at > now() - interval '30 days'
    ) h
    order by added_at desc, position, id`);
  return rows.map(({ history, price_cents, old_price_cents, sold_out, gallery, checked_at, added_at, position, ...item }) => ({
    ...item, price: price_cents / 100, oldPrice: old_price_cents / 100,
    discount: Math.round(100 * (old_price_cents - price_cents) / old_price_cents),
    ...(sold_out && { soldOut: sold_out }), ...(gallery && { gallery }),
    ...(history?.length && { history: history.at(-1)[0] < checked_at.getTime()
      ? [...history, [checked_at.getTime(), price_cents]] : history }),
    checkedAt: checked_at.toISOString(),
  }));
}
