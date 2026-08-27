# Knowledge Graph Explorer

A small graph-database application built on **CognoDB** for the Wexa AI take-home
assignment. Search a technology, skill, role, or concept and see how it connects
to everything else in the ecosystem — what it's related to, what it requires,
and what to learn next.

**Live demo:** _add your Vercel URL here after deploying (see [Deploy](#deploy))_
**Screen recording:** _add your recording link here_

## The use case

Someone learning software engineering — a student, a career-changer, an engineer
picking up a new stack — usually has one recurring question: *"I know X, what's
connected to it, and what should I look at next?"* That's a graph question. The
interesting answers aren't rows in a table, they're paths: React relates to
Redux and Next.js, Next.js requires cloud deployment skills, that skill is used
by DevOps Engineers and Cloud Architects. The Explorer lets you start anywhere
in that web and walk it visually.

## Why a graph database?

The relationships *are* the data here, not a side detail joined in for context.
Two things a relational schema would genuinely struggle with:

**Unbounded-depth traversal.** "What's connected to React within 3 hops?" means
walking `RELATED_TO`, `REQUIRES`, `USED_IN`, and `PART_OF` edges in any
combination, to a depth that varies per query. In Cypher that's one line:

```cypher
MATCH path = (t {name: $name})-[*1..3]-(connected)
RETURN path
```

The relational equivalent is a recursive CTE with a manually bounded depth, a
join back to itself at every level, and a query plan that degrades as the depth
grows. In CognoDB this is a native pointer-chase — the engine follows
relationship pointers directly rather than computing a join on every hop, so
adding a hop is cheap instead of another self-join.

**"What should I learn next?"** — technologies within 2 hops of a starting
point that *aren't already* a direct neighbor (see [query 3](#the-queries)
below). That's a variable-length traversal filtered against a negative
existence pattern, evaluated in a single pass. Expressing "connected, but not
too directly connected" in SQL means materializing the 1-hop and 2-hop sets
separately and diffing them — doable, but it's exactly the kind of query a
graph model expresses directly and a relational one has to work around.

At the scale this app runs at (a few hundred nodes) a relational database
would also work, functionally. The point of this assignment is judgment, so
it's worth being honest about that: the win here isn't that SQL *can't* do
this, it's that the graph model matches how the data is actually shaped and
queried, so the code reads the way the problem does.

## Data model

Four node labels, four relationship types. Deliberately scoped down from a
larger seven-label pitch (adding `Person`/`Company`/`Project` with
`KNOWS`/`WORKS_AT`) to something that can be built, seeded, and defended
end-to-end within the assignment window — the schema is additive if extended
later.

```
(:Technology {name, category, description})
(:Concept    {name, description})
(:Skill      {name, description})
(:Role       {name, description})

(:Technology) -[:RELATED_TO]-> (:Technology)
(:Technology) -[:REQUIRES]->   (:Skill)
(:Skill)      -[:USED_IN]->    (:Role)
(:Concept)    -[:PART_OF]->    (:Technology)
```

```mermaid
graph LR
  Technology -->|RELATED_TO| Technology
  Technology -->|REQUIRES| Skill
  Skill -->|USED_IN| Role
  Concept -->|PART_OF| Technology
```

The seed dataset (`scripts/seed-data.json`) has 83 nodes and 109 relationships
across real, recognizable technologies (React, Django, Kubernetes, PostgreSQL,
and so on) — small enough to stay comfortably inside CognoDB's free-tier
limits, large enough that a 3-hop traversal from a popular node returns a
genuinely connected neighborhood rather than three isolated dots.

## Project structure

```
knowledge-graph-explorer/
├── app/
│   ├── page.jsx                    # landing / search
│   ├── explorer/page.jsx           # explorer shell (Suspense boundary)
│   └── api/
│       ├── health/route.js         # connectivity probe
│       ├── search/route.js         # query 5 — autocomplete
│       ├── node/[name]/route.js    # query 2 — multi-hop subgraph
│       ├── path/route.js           # query 4 — shortest path
│       └── suggestions/[name]/route.js  # queries 3 & 6 — recommendations
├── components/
│   ├── ExplorerContent.jsx         # client logic for the explorer route
│   ├── GraphView.jsx               # react-force-graph-2d canvas
│   ├── SearchBar.jsx               # debounced autocomplete
│   ├── NodeDetailPanel.jsx         # selected-node detail + suggestions
│   ├── StateBanner.jsx             # shared loading/empty/error banner
│   └── Legend.jsx
├── lib/
│   ├── neo4j.js                    # CognoDB driver singleton + query helpers
│   ├── apiError.js                 # shared graceful-failure response
│   └── shapeGraph.js               # driver records -> {nodes, links}
├── scripts/
│   ├── seed-data.json
│   ├── seed.js                     # loads the seed data (parameterized)
│   └── check-connection.js         # one-off connectivity sanity check
├── .env.example
└── README.md
```

## Setup

### 1. Create a CognoDB instance

1. Sign up at [console.cognodb.com/signup](https://console.cognodb.com/signup) — no card required.
2. Create a free **c0** instance and pick a region.
3. Copy the connection URI (`bolt+s://<instance-id>.databases.cognodb.cloud`)
   and the generated password — it's shown once. The username is always
   `cognodb`.

### 2. Configure and install

```bash
git clone <this-repo-url>
cd knowledge-graph-explorer
cp .env.example .env.local
# edit .env.local with your COGNODB_URI and COGNODB_PASSWORD
npm install
```

### 3. Verify the connection, then seed

```bash
npm run check-connection   # confirms the driver can reach your instance
npm run seed                # loads scripts/seed-data.json (clears the graph first)
```

### 4. Run it

```bash
npm run dev
# http://localhost:3000
```

## The queries

All six run through `lib/neo4j.js`'s `runQuery`/`runWrite`, which pass values
as a parameter map (`{ name, hops, from, to, query }`) — nothing is ever
string-concatenated into Cypher. The one exception worth calling out: hop
count and relationship type/label names are substituted directly (Cypher
can't parameterize those), but only after being validated against a small
fixed set the code itself defines — never from raw request input. See the
comments in `scripts/seed.js` and `app/api/node/[name]/route.js` for exactly
where and why.

| # | Route | What it does |
|---|-------|--------------|
| 1 | `GET /api/node/[name]` (0 hops, internal) | Node detail lookup by name |
| 2 | `GET /api/node/[name]?hops=1..3` | **Multi-hop traversal** — every node reachable within *n* hops, for the Explorer canvas |
| 3 | `GET /api/suggestions/[name]` | **"What to learn next"** — Technologies within 2 hops that aren't already a direct neighbor. The awkward-in-SQL query (see [above](#why-a-graph-database)) |
| 4 | `GET /api/path?from=&to=` | Shortest path between two named nodes, any relationship type |
| 5 | `GET /api/search?q=` | Autocomplete across all four labels |
| 6 | `GET /api/suggestions/[name]` (skills half) | Skills required across a technology's 2-hop neighborhood, aggregated by which related technologies need them |

Query 2, the multi-hop traversal:

```cypher
MATCH path = (t {name: $name})-[*1..3]-(connected)
RETURN path
LIMIT 75
```

Query 3, the recommendation query:

```cypher
MATCH (start:Technology {name: $name})-[:RELATED_TO*1..2]-(next:Technology)
WHERE next <> start AND NOT (start)-[:RELATED_TO]-(next)
RETURN DISTINCT next.name AS name, next.category AS category
ORDER BY name
LIMIT 10
```

## Error handling

Every route wraps its query in `try/catch`; a driver failure never reaches the
client as a raw error or stack trace — `lib/apiError.js` turns it into a
plain-language message with a `503`. The frontend checks `response.ok` and
renders the shared error banner (with a retry button) instead of throwing into
the React tree. Verified two ways during development: with no `.env.local` at
all (`ConfigError`, fails instantly) and against a CognoDB URI that doesn't
resolve (`connectionTimeout: 8000` in `lib/neo4j.js` bounds how long a
genuinely unreachable instance can hang a request). See
[`docs/screenshots/explorer-error-state.png`](docs/screenshots/explorer-error-state.png).

## Environment variables

| Variable | Description |
|---|---|
| `COGNODB_URI` | `bolt+s://<instance-id>.databases.cognodb.cloud`, from the CognoDB console |
| `COGNODB_USER` | Always `cognodb` |
| `COGNODB_PASSWORD` | Shown once at instance creation — store it, don't lose it |

None of these are committed — `.env.local` is git-ignored; `.env.example`
documents the shape.

## Screenshots

**Landing / search**
![Landing page](docs/screenshots/landing.png)

**Graceful error state** (database unreachable)
![Error state](docs/screenshots/explorer-error-state.png)

_Add a populated explorer screenshot (graph + node detail panel) here once
your CognoDB instance is seeded — `npm run dev`, open `/explorer?node=React`,
and capture it._

## Deploy

```bash
npx vercel
```

Then, in the Vercel project's **Settings → Environment Variables**, add
`COGNODB_URI`, `COGNODB_USER`, and `COGNODB_PASSWORD` for Production (and
Preview, if you want PR previews to work too), and redeploy — env vars don't
apply retroactively to a build that already ran.

Keep the CognoDB instance running after submission; the assignment notes it
may be queried live during review.

## Known limitations / notes for reviewers

- `npm audit` reports high-severity advisories in `postcss`, pulled in
  transitively by Next.js 14's own build tooling (source-map handling in the
  bundler, not the deployed runtime). Fixing them cleanly requires Next 15/16,
  which was out of scope for this window; noting it here rather than leaving
  it silent.
- The seed dataset is illustrative, not exhaustive — it's sized to demonstrate
  the traversal patterns clearly on a free-tier instance, not to model the
  entire software ecosystem.
