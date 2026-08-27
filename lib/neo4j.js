import neo4j from 'neo4j-driver';

let driver;

/**
 * Lazily create a single driver instance for the process. CognoDB speaks
 * openCypher over Bolt (5.0–5.4) and is a drop-in target for the official
 * Neo4j drivers — this is the same code you'd write against Neo4j AuraDB,
 * pointed at a bolt+s://...databases.cognodb.cloud host instead.
 */
export function getDriver() {
  if (!driver) {
    const { COGNODB_URI, COGNODB_USER, COGNODB_PASSWORD } = process.env;
    if (!COGNODB_URI || !COGNODB_USER || !COGNODB_PASSWORD) {
      throw new ConfigError(
        'Missing CognoDB connection environment variables (COGNODB_URI, COGNODB_USER, COGNODB_PASSWORD). ' +
          'Copy .env.example to .env.local and fill them in from console.cognodb.com.'
      );
    }
    driver = neo4j.driver(COGNODB_URI, neo4j.auth.basic(COGNODB_USER, COGNODB_PASSWORD), {
      maxConnectionPoolSize: 20,
      // Keep individual queries from hanging (the driver's own defaults run
      // up to 30s) if CognoDB is unreachable — fail fast so the API can
      // return a clean 503 well within a typical serverless function limit,
      // instead of the platform timing the request out for us.
      connectionAcquisitionTimeout: 8000,
      connectionTimeout: 8000,
    });
  }
  return driver;
}

/** Thrown when env vars are missing — distinct from a live connectivity failure. */
export class ConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ConfigError';
  }
}

/**
 * Run a read query inside a managed transaction (auto-retries on transient
 * errors — a leader change or brief disconnect on the free-tier instance).
 * Always call with a parameter map; never build Cypher with string
 * concatenation.
 */
export async function runQuery(cypher, params = {}) {
  const session = getDriver().session({ defaultAccessMode: neo4j.session.READ });
  try {
    const result = await session.executeRead((tx) => tx.run(cypher, params));
    return result.records;
  } finally {
    await session.close();
  }
}

/** Same as runQuery but for writes (used only by the seed script). */
export async function runWrite(cypher, params = {}) {
  const session = getDriver().session({ defaultAccessMode: neo4j.session.WRITE });
  try {
    return await session.executeWrite((tx) => tx.run(cypher, params));
  } finally {
    await session.close();
  }
}

/** Cheap connectivity probe used by /api/health and the seed/check scripts. */
export async function verifyConnection() {
  await getDriver().verifyConnectivity();
}

export async function closeDriver() {
  if (driver) {
    await driver.close();
    driver = undefined;
  }
}
