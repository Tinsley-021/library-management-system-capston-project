import { useState } from 'react';
import { Bookmark, BookmarkCheck, BookOpen, Search } from 'lucide-react';
import { getSdgMeta, SDG_GOALS } from '../data/sdgMeta';
import type { ReadingListEntry, SdgResource } from '../lib/api';

interface CatalogViewProps {
  resources: SdgResource[];
  loading: boolean;
  error: string | null;
  selectedSdg: number | null;
  selectedType: string;
  searchQuery: string;
  onSdgChange: (sdg: number | null) => void;
  onTypeChange: (type: string) => void;
  onSearchChange: (q: string) => void;
  readingEntries: ReadingListEntry[];
  onToggleSave: (resource: SdgResource) => Promise<void>;
  onOpenDossier: (resource: SdgResource) => void;
  savingResourceId: number | null;
}

const RESOURCE_TYPES = ['All', 'Monograph', 'Field Study', 'Policy Brief', 'Report'];

function SdgGeometricMark({ sdgNumber, accentHex }: { sdgNumber: number; accentHex: string }) {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="4"
        fill="#F3EFE6"
        stroke="#D6CEBE"
        strokeWidth="1"
      />
      <circle cx="16" cy="16" r="9" fill="none" stroke={accentHex} strokeWidth="1.5" />
      <text
        x="16"
        y="19.5"
        textAnchor="middle"
        fontSize="10"
        fontFamily="IBM Plex Mono, monospace"
        fontWeight="500"
        fill="#1C1917"
      >
        {String(sdgNumber).padStart(2, '0')}
      </text>
    </svg>
  );
}

function ResourceCover({ resource }: { resource: SdgResource }) {
  const [failed, setFailed] = useState(false);
  const meta = getSdgMeta(resource.sdgNumber);

  if (!resource.imagePath || failed) {
    return null;
  }

  return (
    <div className="mb-4 aspect-[4/3] w-full overflow-hidden rounded-md border border-stone-200 bg-[#EBE6DF]">
      <img
        src={resource.imagePath}
        alt={`${resource.title} — ${meta.title}`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
      />
    </div>
  );
}

export function CatalogView({
  resources,
  loading,
  error,
  selectedSdg,
  selectedType,
  searchQuery,
  onSdgChange,
  onTypeChange,
  onSearchChange,
  readingEntries,
  onToggleSave,
  onOpenDossier,
  savingResourceId,
}: CatalogViewProps) {
  const savedMap = new Map(readingEntries.map((entry) => [entry.resourceId, entry]));

  const featuredResources = resources.filter((r) => Boolean(r.imagePath));
  const archivalResources = resources.filter((r) => !r.imagePath);

  return (
    <section id="archive-catalog" className="mx-auto max-w-7xl px-6 py-12 lg:px-10">
      <div className="flex flex-col gap-6 border-b border-stone-200 pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-stone-500">
            Curated UN SDG Bibliography
          </p>
          <h2 className="mt-1.5 font-serif text-3xl font-medium text-stone-900">
            Research Archive &amp; Policy Briefs
          </h2>
        </div>

        {/* Workspace filter controls */}
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search title, author, target..."
              aria-label="Search publications"
              className="w-full sm:w-64 rounded-md border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by UN Sustainable Development Goal"
            value={selectedSdg ?? ''}
            onChange={(e) =>
              onSdgChange(e.target.value ? Number(e.target.value) : null)
            }
            className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-800 focus:border-[#14532D] focus:outline-none"
          >
            <option value="">All 17 UN SDGs</option>
            {SDG_GOALS.map((goal) => (
              <option key={goal.number} value={goal.number}>
                Goal {String(goal.number).padStart(2, '0')} — {goal.shortTitle}
              </option>
            ))}
          </select>

          <div
            role="group"
            aria-label="Filter by publication type"
            className="flex items-center gap-1 rounded-md border border-stone-200 bg-[#F3EFE6] p-1 overflow-x-auto"
          >
            {RESOURCE_TYPES.map((type) => {
              const active = selectedType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => onTypeChange(type)}
                  className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                    active
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {type}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
          {[1, 2, 3, 4].map((skeleton) => (
            <div
              key={skeleton}
              className="h-80 animate-pulse rounded-lg border border-stone-200 bg-[#F3EFE6]"
            />
          ))}
        </div>
      ) : resources.length === 0 ? (
        <div className="mt-12 rounded-lg border border-stone-200 bg-white p-10 text-center">
          <p className="font-serif text-xl text-stone-900">
            No matching publications in the archive
          </p>
          <p className="mt-2 text-sm text-stone-600">
            Adjust your SDG goal filter or search terms to view the full bibliography.
          </p>
          <button
            type="button"
            onClick={() => {
              onSdgChange(null);
              onTypeChange('All');
              onSearchChange('');
            }}
            className="mt-5 rounded-md bg-[#14532D] px-4 py-2 text-xs font-medium text-white hover:bg-[#166534] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          {/* Tier 1: Featured Visual Monographs */}
          {featuredResources.length > 0 && (
            <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
              {featuredResources.map((resource) => {
                const meta = getSdgMeta(resource.sdgNumber);
                const savedEntry = savedMap.get(resource.id);
                const isSaving = savingResourceId === resource.id;

                return (
                  <article
                    key={resource.id}
                    className="group flex flex-col justify-between rounded-lg border border-stone-200 bg-white p-6 transition-colors duration-150 hover:border-stone-300"
                  >
                    <div>
                      <ResourceCover resource={resource} />

                      <div className="flex items-center gap-2 text-xs text-stone-500 tabular-nums">
                        <span className="font-mono text-stone-700">
                          {resource.accessionCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>SDG {resource.sdgNumber}: {meta.shortTitle}</span>
                        <span aria-hidden="true">·</span>
                        <span>{resource.sdgTarget}</span>
                        <span aria-hidden="true">·</span>
                        <span>{resource.readMinutes} min read</span>
                      </div>

                      <h3 className="mt-2.5 font-serif text-xl font-medium text-stone-900 leading-snug">
                        <button
                          type="button"
                          onClick={() => onOpenDossier(resource)}
                          className="text-left hover:underline decoration-stone-400 underline-offset-4 cursor-pointer"
                        >
                          {resource.title}
                        </button>
                      </h3>

                      <p className="mt-2 text-sm text-stone-600 leading-relaxed">
                        {resource.summary}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-4 border-t border-stone-100 pt-4">
                      <span className="text-xs text-stone-500 truncate">
                        {resource.author} ({resource.publicationYear})
                      </span>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenDossier(resource)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-100 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          Read Dossier
                        </button>

                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void onToggleSave(resource)}
                          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                            savedEntry
                              ? 'border border-[#14532D] bg-[#F0FDF4] text-[#14532D]'
                              : 'bg-[#14532D] text-white hover:bg-[#166534]'
                          }`}
                        >
                          {savedEntry ? (
                            <>
                              <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              Saved
                            </>
                          ) : (
                            <>
                              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                              Save
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Tier 2: Archival Index Publications (Typographic Cards) */}
          {archivalResources.length > 0 && (
            <div className="mt-12">
              <h3 className="font-serif text-xl font-medium text-stone-900">
                Archival Index &amp; Policy Series
              </h3>
              <div className="mt-4 divide-y divide-stone-200 border-y border-stone-200 bg-white">
                {archivalResources.map((resource) => {
                  const meta = getSdgMeta(resource.sdgNumber);
                  const savedEntry = savedMap.get(resource.id);
                  const isSaving = savingResourceId === resource.id;

                  return (
                    <article
                      key={resource.id}
                      className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between hover:bg-[#FBF9F5] transition-colors duration-150"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <SdgGeometricMark
                          sdgNumber={resource.sdgNumber}
                          accentHex={meta.accentHex}
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 tabular-nums">
                            <span className="font-mono text-stone-700">
                              {resource.accessionCode}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{meta.title}</span>
                            <span aria-hidden="true">·</span>
                            <span>{resource.sdgTarget}</span>
                            <span aria-hidden="true">·</span>
                            <span>{resource.resourceType}</span>
                            <span aria-hidden="true">·</span>
                            <span>{resource.readMinutes} min</span>
                          </div>
                          <h4 className="mt-1 font-serif text-lg font-medium text-stone-900">
                            <button
                              type="button"
                              onClick={() => onOpenDossier(resource)}
                              className="text-left hover:underline decoration-stone-400 underline-offset-4 cursor-pointer"
                            >
                              {resource.title}
                            </button>
                          </h4>
                          <p className="mt-1 text-sm text-stone-600 line-clamp-2 max-w-3xl">
                            {resource.keyTakeaway}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => onOpenDossier(resource)}
                          className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-100 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Read Dossier
                        </button>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void onToggleSave(resource)}
                          className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                            savedEntry
                              ? 'border border-[#14532D] bg-[#F0FDF4] text-[#14532D]'
                              : 'bg-[#14532D] text-white hover:bg-[#166534]'
                          }`}
                        >
                          {savedEntry ? 'Saved' : 'Save'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
