import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { getCatalog, importDemo, initialize, parseDemo, seed } from '../db/catalog.js';
import { studioProducts } from '../src/studio/products.js';
import { catalogData } from '../src/catalog/catalog.js';
import { parseRoute } from '../src/app/routes.js';

const csv = await readFile(new URL('../db/examples/studio.demo.csv', import.meta.url), 'utf8');
const [header, first] = csv.split('\n');
const one = [header, first].join('\n');
const products = studioProducts(code => code);
const count = products.length;

test('strict snapshots reject bad data and conflicting duplicates', () => {
  for (const bad of [header, first, one.replace('EUR', 'USD'), one.replace('58.99', '58.999'),
    one.replace('58.99', '0'), one.replace(',100,', ',45,'), one.replace('one,', 'one,one'),
    one.replace('one,', 'invalid,'), one.replace('081,58', 'unknown,58'),
    one + '\n' + first.replace('58.99', '70')]) assert.throws(() => parseDemo(bad));
  assert.equal(parseDemo(csv + '\n' + first).length, 4);
});

test('Postgres catalogue, history, rollback and visibility', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  const query = async sql => (await db.query(sql)).rows;
  const history = () => query('select * from dealhub.price_history');
  const load = value => importDemo(db, () => value);
  await initialize(db);
  await initialize(db);
  const initial = await getCatalog(db);
  assert.deepEqual(initial.map(p => p.id), products.map(p => p.id));
  for (const [i, p] of initial.entries()) {
    const { sku, history, soldOut, ...expected } = products[i];
    const { checkedAt, history: series, soldOut: missing, ...actual } = p;
    assert.deepEqual(actual, expected);
    assert.deepEqual(missing ?? [], soldOut);
  }
  assert.equal((await history()).length, count);

  await load(csv.replace('58.99', '65'));
  await load(csv);
  await load(csv);
  const updated = await getCatalog(db);
  assert.equal(updated.length, count + 3);
  assert.equal((await history()).length, count + 5);
  const glasses = updated.find(p => p.id === 'import--sample-1');
  assert.equal(glasses.price, 58.99);
  assert.equal(glasses.history[0][1], 6500);
  assert.equal(glasses.history.at(-1)[1], 5899);
  assert.equal(updated.find(p => p.id === 'import--sample-2').sizes.includes('39'), false);
  assert.equal(updated.some(p => p.id === 'import--sample-3'), false);
  await assert.rejects(load(csv.replace('58.99', '-1')));
  assert.deepEqual(await getCatalog(db), updated);
  await db.exec("alter table dealhub.products add constraint simulate_failure check (model <> 'Rejected')");
  await assert.rejects(load(csv.replace('58.99', '55').replace(',Drift 02,', ',Rejected,')));
  assert.deepEqual(await getCatalog(db), updated);
  assert.equal((await history()).length, count + 5);
  assert.equal((await query('select * from dealhub.scraper_logs where error_code is not null')).length, 2);

  await load(one.replace('sample-1,DP Line 01', 'dp-001,Test  Brand'));
  const items = await getCatalog(db);
  const data = catalogData(items);
  assert.equal(items.length, count + 1);
  assert.equal(items.find(p => p.id === 'dp-001').store, 'DealPoint');
  assert.equal(parseRoute('#/product/import--dp-001', data).product.brand, 'Test Brand');
  assert.equal(parseRoute('#/catalog?brand=Test+Brand', data).params.brand, 'Test Brand');
  assert.equal(parseRoute('#/product/import--sample-1', data).page, 'missing');

  await load(one.replace('58.99', '100'));
  assert.equal((await getCatalog(db)).length, count);
  await load(one);
  await db.exec("update dealhub.products set expires_at=now() - interval '1 minute' where id='import--sample-1'");
  assert.equal((await getCatalog(db)).length, count);
  await seed(db);
  assert.equal((await getCatalog(db)).length, count);
  await db.exec('create role visitor; set role visitor');
  await assert.rejects(query('select * from dealhub.catalog'), { code: '42501' });
  await assert.rejects(query('delete from dealhub.products'), { code: '42501' });
});
