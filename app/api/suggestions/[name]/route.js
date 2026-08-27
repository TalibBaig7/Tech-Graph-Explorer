import { NextResponse } from 'next/server';
import { runQuery } from '@/lib/neo4j';
import { dbErrorResponse } from '@/lib/apiError';

export const dynamic = 'force-dynamic';

// Query 3 — "what should I learn next" recommendation. Finds Technologies
// reachable within 2 RELATED_TO hops that are NOT already a direct neighbor
// of the starting node — i.e. plausible next steps rather than things
// already obviously connected. This is the query a relational schema would
// find genuinely awkward: it's a variable-length, unbounded-depth traversal
// filtered against a negative existence pattern, evaluated in one pass.
const SUGGESTIONS_CYPHER = `
  MATCH (start:Technology {name: $name})-[:RELATED_TO*1..2]-(next:Technology)
  WHERE next <> start AND NOT (start)-[:RELATED_TO]-(next)
  RETURN DISTINCT next.name AS name, next.category AS category
  ORDER BY name
  LIMIT 10
`;

// Query 6 — skills required across the local neighborhood, aggregated by
// which related technologies need them.
const SKILLS_CYPHER = `
  MATCH (t:Technology {name: $name})-[:RELATED_TO*0..2]-(related:Technology)-[:REQUIRES]->(s:Skill)
  RETURN DISTINCT s.name AS skill, collect(DISTINCT related.name) AS neededBy
  ORDER BY skill
  LIMIT 20
`;

export async function GET(request, { params }) {
  const name = decodeURIComponent(params.name);

  try {
    const [suggestionRecords, skillRecords] = await Promise.all([
      runQuery(SUGGESTIONS_CYPHER, { name }),
      runQuery(SKILLS_CYPHER, { name }),
    ]);

    return NextResponse.json({
      suggestions: suggestionRecords.map((r) => ({ name: r.get('name'), category: r.get('category') })),
      skills: skillRecords.map((r) => ({ name: r.get('skill'), neededBy: r.get('neededBy') })),
    });
  } catch (err) {
    return dbErrorResponse(err);
  }
}
