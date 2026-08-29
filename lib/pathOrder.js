/**
 * Given a { nodes, links } graph that represents a single shortest path (as
 * returned by /api/path) — a simple chain with no branching — walks it from
 * the node named `fromName` to the node named `toName` and returns an
 * ordered list of steps for display: [{ node, relType }, ...], `relType`
 * being the relationship walked to reach that node (null for the first).
 *
 * Returns null if the walk can't be completed (shouldn't happen for a
 * well-formed shortestPath response, but this is user-supplied names hitting
 * a live database, so it's checked defensively rather than assumed).
 */
export function orderPathSteps(graph, fromName, toName) {
  const { nodes, links } = graph;
  if (!nodes?.length) return null;

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const adjacency = new Map(nodes.map((n) => [n.id, []]));

  for (const l of links) {
    const sourceId = typeof l.source === 'object' ? l.source.id : l.source;
    const targetId = typeof l.target === 'object' ? l.target.id : l.target;
    adjacency.get(sourceId)?.push({ id: targetId, type: l.type });
    adjacency.get(targetId)?.push({ id: sourceId, type: l.type });
  }

  const start = nodes.find((n) => n.name === fromName);
  const end = nodes.find((n) => n.name === toName);
  if (!start || !end) return null;

  const steps = [{ node: start, relType: null }];
  const visited = new Set([start.id]);
  let current = start;

  while (current.id !== end.id) {
    const next = (adjacency.get(current.id) ?? []).find((edge) => !visited.has(edge.id));
    if (!next) return null;
    const nextNode = byId.get(next.id);
    if (!nextNode) return null;
    steps.push({ node: nextNode, relType: next.type });
    visited.add(next.id);
    current = nextNode;
  }

  return steps;
}
