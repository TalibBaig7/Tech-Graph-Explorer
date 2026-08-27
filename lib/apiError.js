import { NextResponse } from 'next/server';
import { ConfigError } from '@/lib/neo4j';

/**
 * Shared graceful-failure path for every route handler. Never leaks a raw
 * driver error or stack trace to the client — logs the detail server-side
 * and returns a plain-language message with a 503.
 */
export function dbErrorResponse(err) {
  console.error('CognoDB query failed:', err.message);
  const configIssue = err instanceof ConfigError;
  return NextResponse.json(
    {
      error: configIssue
        ? 'The graph database is not configured yet. Add your CognoDB credentials to .env.local.'
        : 'The graph database is unreachable right now. Please try again shortly.',
    },
    { status: 503 }
  );
}
