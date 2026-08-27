/**
 * Converts raw neo4j-driver records (containing Path, Node, or Relationship
 * values) into the { nodes, links } shape react-force-graph-2d expects,
 * de-duplicating nodes/edges that appear in more than one returned path.
 */
export function shapeGraph(records, { fieldName = 'path' } = {}) {
  const nodes = new Map();
  const links = new Map();

  const addNode = (node) => {
    const id = node.identity.toString();
    if (!nodes.has(id)) {
      nodes.set(id, {
        id,
        name: node.properties.name,
        type: node.labels[0],
        description: node.properties.description ?? null,
        category: node.properties.category ?? null,
      });
    }
  };

  const addRelationship = (rel) => {
    const id = rel.identity.toString();
    if (!links.has(id)) {
      links.set(id, {
        id,
        source: rel.start.toString(),
        target: rel.end.toString(),
        type: rel.type,
      });
    }
  };

  for (const record of records) {
    const value = record.get(fieldName);
    if (!value) continue;

    // A neo4j-driver Path exposes .segments, each with start/relationship/end.
    if (value.segments) {
      for (const segment of value.segments) {
        addNode(segment.start);
        addNode(segment.end);
        addRelationship(segment.relationship);
      }
      // Paths of length 0 (a lone matched node) still need their node added.
      if (value.segments.length === 0 && value.start) {
        addNode(value.start);
      }
    }
  }

  return { nodes: [...nodes.values()], links: [...links.values()] };
}

/** Shapes a flat (node, relationship, node) triple result — used by the node-detail query. */
export function shapeTriples(records) {
  const nodes = new Map();
  const links = new Map();

  for (const record of records) {
    const t = record.get('t');
    const r = record.get('r');
    const n = record.get('n');
    if (t) {
      nodes.set(t.identity.toString(), {
        id: t.identity.toString(),
        name: t.properties.name,
        type: t.labels[0],
        description: t.properties.description ?? null,
        category: t.properties.category ?? null,
      });
    }
    if (n) {
      nodes.set(n.identity.toString(), {
        id: n.identity.toString(),
        name: n.properties.name,
        type: n.labels[0],
        description: n.properties.description ?? null,
        category: n.properties.category ?? null,
      });
    }
    if (r) {
      links.set(r.identity.toString(), {
        id: r.identity.toString(),
        source: r.start.toString(),
        target: r.end.toString(),
        type: r.type,
      });
    }
  }

  return { nodes: [...nodes.values()], links: [...links.values()] };
}
