// Loads scripts/seed-data.json into CognoDB.
//
// Every value that comes from the data file is passed as a query parameter
// ($nodes, $rels) — never string-concatenated. The only things interpolated
// directly into the Cypher text are the node label and relationship type
// names, and those come from the two small, fixed arrays below (LABELLED_SETS,
// REL_TYPES) that this file itself defines — not from the data file, and
// never from user input. Cypher doesn't support parameterising labels or
// relationship types, so a fixed whitelist like this is the standard,
// injection-safe way to do a bulk load with more than one type.
//
// Usage: npm run seed
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { getDriver, closeDriver } from '../lib/neo4j.js';

// Read + JSON.parse instead of a JSON import attribute — the import-assertion
// syntax (`assert`/`with { type: 'json' }`) differs across Node versions, so
// this avoids pinning the script to whichever one happens to be installed.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(path.join(__dirname, 'seed-data.json'), 'utf-8'));

const LABELLED_SETS = [
  ['Technology', data.technologies],
  ['Concept', data.concepts],
  ['Skill', data.skills],
  ['Role', data.roles],
];

const REL_TYPES = ['RELATED_TO', 'REQUIRES', 'USED_IN', 'PART_OF'];

async function seed() {
  const driver = getDriver();
  const session = driver.session();
  try {
    console.log('Clearing existing graph...');
    await session.executeWrite((tx) => tx.run('MATCH (n) DETACH DELETE n'));

    for (const [label, nodes] of LABELLED_SETS) {
      console.log(`Loading ${nodes.length} :${label} nodes...`);
      await session.executeWrite((tx) =>
        tx.run(
          `UNWIND $nodes AS node
           MERGE (n:${label} {name: node.name})
           SET n += node.properties`,
          { nodes }
        )
      );
    }

    for (const type of REL_TYPES) {
      const rels = data.relationships.filter((r) => r.type === type);
      if (rels.length === 0) continue;
      console.log(`Loading ${rels.length} :${type} relationships...`);
      await session.executeWrite((tx) =>
        tx.run(
          `UNWIND $rels AS rel
           MATCH (a {name: rel.from}), (b {name: rel.to})
           MERGE (a)-[:${type}]->(b)`,
          { rels }
        )
      );
    }

    const [{ nodeCount, relCount }] = (
      await session.executeRead((tx) =>
        tx.run(
          `MATCH (n) WITH count(n) AS nodeCount
           MATCH ()-[r]->() RETURN nodeCount, count(r) AS relCount`
        )
      )
    ).records.map((r) => ({
      nodeCount: r.get('nodeCount').toNumber(),
      relCount: r.get('relCount').toNumber(),
    }));

    console.log(`Seed complete: ${nodeCount} nodes, ${relCount} relationships.`);
  } finally {
    await session.close();
    await closeDriver();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exitCode = 1;
});
