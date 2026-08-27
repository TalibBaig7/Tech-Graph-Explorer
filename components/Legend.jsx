'use client';

const ITEMS = [
  { type: 'Technology', color: 'var(--node-technology)' },
  { type: 'Skill', color: 'var(--node-skill)' },
  { type: 'Role', color: 'var(--node-role)' },
  { type: 'Concept', color: 'var(--node-concept)' },
];

export default function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
      {ITEMS.map((item) => (
        <span key={item.type} className="flex items-center gap-1.5 text-xs font-medium text-muted">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: item.color }}
            aria-hidden="true"
          />
          {item.type}
        </span>
      ))}
    </div>
  );
}
