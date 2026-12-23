import { mkdir, readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import lockfile from 'proper-lockfile';
import { getCatalog, importDemo, initialize, seed } from './catalog.js';

const directory = join(homedir(), '.dealpoint', 'studio-db');
const [command, file] = process.argv.slice(2);

async function serve(db) {
  const { createServer } = await import('vite');
  const server = await createServer({
    mode: 'localdb',
    server: { host: '127.0.0.1', cors: false },
    plugins: [{
      name: 'local-demo-catalog',
      configureServer(server) {
        server.middlewares.use('/api/catalog', async (req, res) => {
          res.setHeader('Cache-Control', 'no-store');
          res.setHeader('Content-Type', 'application/json');
          if (req.method !== 'GET') {
            res.writeHead(405, { Allow: 'GET' });
            return res.end();
          }
          try {
            res.end(JSON.stringify(await getCatalog(db)));
          } catch {
            res.writeHead(503);
            res.end('{"error":"catalog_unavailable"}');
          }
        });
      },
    }],
  });
  await server.listen();
  server.printUrls();
  await new Promise(resolve => {
    process.once('SIGINT', resolve);
    process.once('SIGTERM', resolve);
    server.httpServer.once('close', resolve);
  });
  await server.close();
}

async function run() {
  if (command === 'import' && !file) throw new Error('Provide a demo CSV path.');
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const release = await lockfile.lock(directory, { stale: 30000 });
  const db = new PGlite(directory);
  try {
    const seeded = await initialize(db);
    if (command === 'serve') return await serve(db);
    if (command === 'seed' && !seeded) await seed(db);
    if (command === 'import') await importDemo(db, () => readFile(file, 'utf8'));
    console.table((await db.query(`select (select count(*) from dealhub.catalog) as visible,
      (select count(*) from dealhub.price_history) as price_records`)).rows);
    console.table((await db.query('select * from dealhub.scraper_logs order by id desc limit 5')).rows);
  } finally {
    await db.close();
    await release();
  }
}

run().catch(error => {
  console.error(error.code === 'ELOCKED' ? 'Stop the running DealPoint database process first.' : error.message);
  process.exitCode = 1;
});
