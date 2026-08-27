import { Suspense } from 'react';
import ExplorerContent from '@/components/ExplorerContent';
import StateBanner from '@/components/StateBanner';

export default function ExplorerPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-5xl px-6 py-10">
          <StateBanner variant="loading" title="Loading the explorer…" />
        </main>
      }
    >
      <ExplorerContent />
    </Suspense>
  );
}
