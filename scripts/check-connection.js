// Quick sanity check that COGNODB_* env vars point at a reachable instance.
// Usage: npm run check-connection
import { verifyConnection, runQuery, closeDriver } from '../lib/neo4j.js';

async function main() {
  console.log('Connecting to CognoDB...');
  await verifyConnection();
  console.log('✓ Connected.');

  const records = await runQuery('RETURN 1 AS ok');
  console.log('✓ Query returned:', records[0].get('ok').toNumber());
}

main()
  .catch((err) => {
    console.error('✗ Connection check failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => closeDriver());
