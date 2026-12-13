// npm run demo:build — the demo's first build (Design §15.22), from Hyoje's machine.
// Reads .env.demo (MONGODB_URI of the DEMO database, e.g. …/fargaze-log-demo). Writes ~26,000
// records at ~50 a second (about 9–10 minutes) so the shared cluster isn't rushed.
// Refuses unless the database name ends in -demo.
import dotenv from 'dotenv';
dotenv.config({ path: '.env.demo' });
process.env.DEMO_SITE = '1';

async function main() {
  if (!process.env.MONGODB_URI) throw new Error('No MONGODB_URI in .env.demo');
  const { buildAll } = require('../src/lib/demo/write');
  const t0 = Date.now();
  await buildAll((s: string) => console.log(s));
  console.log(`done in ${Math.round((Date.now() - t0) / 1000)} s`);
  process.exit(0);
}
main().catch(e => { console.error(e); process.exit(1); });
