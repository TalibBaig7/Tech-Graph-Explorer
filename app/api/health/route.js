import { NextResponse } from 'next/server';
import { verifyConnection, ConfigError } from '@/lib/neo4j';

// Never statically evaluate this route at build time or cache its result —
// it must hit CognoDB fresh on every call.
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await verifyConnection();
    return NextResponse.json({ status: 'ok' });
  } catch (err) {
    const configIssue = err instanceof ConfigError;
    console.error('Health check failed:', err.message);
    return NextResponse.json(
      {
        status: 'unreachable',
        error: configIssue
          ? 'CognoDB is not configured yet — set COGNODB_URI, COGNODB_USER, and COGNODB_PASSWORD.'
          : 'Could not reach CognoDB.',
      },
      { status: 503 }
    );
  }
}
