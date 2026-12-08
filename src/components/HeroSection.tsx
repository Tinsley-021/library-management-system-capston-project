import { useState } from 'react';
import { ArrowRight, Compass } from 'lucide-react';
import type { ImpactAnalyticsResponse } from '../lib/api';

interface HeroSectionProps {
  resourceCount: number;
  analytics: ImpactAnalyticsResponse | null;
  onExploreCatalog: () => void;
  onOpenImpactStudio: () => void;
}

export function HeroSection({
  resourceCount,
  analytics,
  onExploreCatalog,
  onOpenImpactStudio,
}: HeroSectionProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const communityCo2e = analytics?.summary.communityCo2eKg ?? 0;
  const communityPledges = analytics?.summary.communityPledgeCount ?? 0;

  return (
    <section className="border-b border-stone-200 bg-[#FBF9F5]">
      <div className="mx-auto max-w-7xl px-6 py-12 lg:px-10 lg:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
          <div className="flex flex-col justify-between lg:col-span-6 lg:pr-6">
            <div>
              <p className="text-xs font-medium tracking-wider text-stone-500">
                2030 Agenda Research Archive · 17 Global Goals
              </p>

              <h1 className="mt-4 font-serif text-4xl font-medium tracking-tight text-stone-900 sm:text-5xl leading-[1.12]">
                Turning sustainability research into measurable civic action.
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-stone-600">
                Explore peer-reviewed UN Sustainable Development Goal monographs,
                curate your synchronized research reading queue, and translate
                evidence into quantified annual emissions and resource pledges.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onExploreCatalog}
                className="inline-flex items-center gap-2 rounded-md bg-[#14532D] px-5 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#166534] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
              >
                Explore Archive
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onOpenImpactStudio}
                className="inline-flex items-center gap-2 rounded-md border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-stone-800 transition-colors duration-150 hover:bg-stone-100 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
              >
                Open Impact Simulator
              </button>
            </div>
          </div>

          <figure className="flex flex-col lg:col-span-6">
            <div className="relative flex-1 overflow-hidden rounded-lg border border-stone-200 bg-[#EBE6DF] min-h-[280px] lg:min-h-[380px]">
              {!imgFailed ? (
                <img
                  src="/src/assets/images/hero_sdg_archive_1796736708898.jpg"
                  alt="Sunlit mass-timber civic pavilion with rooftop solar louvers and native botanical terrace"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover lg:h-full"
                />
              ) : (
                <div className="flex h-full min-h-[280px] flex-col items-center justify-center p-8 text-center text-stone-600">
                  <Compass className="h-8 w-8 text-[#14532D]" aria-hidden="true" />
                  <p className="mt-3 font-serif text-lg text-stone-800">
                    UN SDG Architecture &amp; Civic Commons Study
                  </p>
                </div>
              )}
            </div>
            <figcaption className="mt-2.5 font-serif text-xs italic text-stone-500">
              Fig. 1 — Mass-timber civic pavilion &amp; photovoltaic louver study, SDG 11 Urban Policy Archive.
            </figcaption>
          </figure>
        </div>

        {/* Full-width 4-column operational metrics strip below the hero split */}
        <div className="mt-12 grid grid-cols-2 gap-6 border-t border-stone-200 pt-8 md:grid-cols-4">
          <div>
            <p className="text-xs text-stone-500">Indexed Monographs</p>
            <p className="mt-1 font-mono text-2xl font-medium text-stone-900 tabular-nums">
              {resourceCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-stone-500">UN Goals Covered</p>
            <p className="mt-1 font-mono text-2xl font-medium text-stone-900 tabular-nums">
              17
            </p>
          </div>
          <div>
            <p className="text-xs text-stone-500">Community Pledges</p>
            <p className="mt-1 font-mono text-2xl font-medium text-stone-900 tabular-nums">
              {communityPledges}
            </p>
          </div>
          <div>
            <p className="text-xs text-stone-500">Annual CO2e Modeled</p>
            <p className="mt-1 font-mono text-2xl font-medium text-[#14532D] tabular-nums">
              {communityCo2e.toLocaleString()} kg
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
