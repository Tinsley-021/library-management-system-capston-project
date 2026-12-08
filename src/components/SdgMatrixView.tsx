import { ArrowUpRight } from 'lucide-react';
import { SDG_GOALS } from '../data/sdgMeta';
import type { ImpactAnalyticsResponse } from '../lib/api';

interface SdgMatrixViewProps {
  analytics: ImpactAnalyticsResponse | null;
  loading: boolean;
  onSelectGoalForCatalog: (sdgNumber: number) => void;
}

export function SdgMatrixView({
  analytics,
  loading,
  onSelectGoalForCatalog,
}: SdgMatrixViewProps) {
  const matrixMap = new Map(
    (analytics?.matrix ?? []).map((cell) => [cell.sdgNumber, cell])
  );

  return (
    <section className="mx-auto max-w-7xl px-6 py-12 lg:px-10">
      <div className="border-b border-stone-200 pb-8">
        <p className="text-xs font-medium text-stone-500">
          UN 2030 Framework Coverage
        </p>
        <h2 className="mt-1.5 font-serif text-3xl font-medium text-stone-900">
          17 Sustainable Development Goals Matrix
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-600">
          Inspect how your saved research readings and committed action pledges
          distribute across all 17 UN Sustainable Development Goals.
        </p>
      </div>

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-36 animate-pulse rounded-lg border border-stone-200 bg-[#F3EFE6]"
            />
          ))}
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SDG_GOALS.map((goal) => {
            const stats = matrixMap.get(goal.number);
            const readingCount = stats?.readingCount ?? 0;
            const pledgeCount = stats?.pledgeCount ?? 0;
            const co2e = stats?.totalCo2eKg ?? 0;

            return (
              <article
                key={goal.number}
                className="flex flex-col justify-between rounded-lg border border-stone-200 bg-white p-5 transition-colors duration-150 hover:border-stone-300"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-stone-500 tabular-nums">
                    <span className="font-mono font-medium text-stone-800">
                      GOAL {String(goal.number).padStart(2, '0')}
                    </span>
                    <span>{goal.defaultTarget}</span>
                  </div>
                  <h3 className="mt-2 font-serif text-lg font-medium text-stone-900">
                    {goal.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                    {goal.focus}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-3.5 text-xs">
                  <div className="flex items-center gap-3 text-stone-600 tabular-nums">
                    <span>{readingCount} saved</span>
                    <span aria-hidden="true">·</span>
                    <span>{pledgeCount} pledges</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[#14532D]">
                      {co2e.toLocaleString()} kg
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectGoalForCatalog(goal.number)}
                    className="inline-flex items-center gap-1 font-medium text-stone-900 hover:text-[#14532D] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Archive
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
