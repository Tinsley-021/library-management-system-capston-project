import { X, Bookmark, BookmarkCheck, ArrowUpRight } from 'lucide-react';
import { getSdgMeta } from '../data/sdgMeta';
import type { ReadingListEntry, SdgResource } from '../lib/api';

interface ResourceDossierModalProps {
  resource: SdgResource | null;
  savedEntry?: ReadingListEntry;
  onClose: () => void;
  onToggleSave: (resource: SdgResource) => Promise<void>;
  onDraftPledge: (resource: SdgResource) => void;
}

export function ResourceDossierModal({
  resource,
  savedEntry,
  onClose,
  onToggleSave,
  onDraftPledge,
}: ResourceDossierModalProps) {
  if (!resource) return null;

  const meta = getSdgMeta(resource.sdgNumber);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dossier-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-[2px]"
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-lg border border-stone-200 bg-[#FBF9F5] p-6 sm:p-8 shadow-xl">
        <div className="flex items-start justify-between gap-6 border-b border-stone-200 pb-5">
          <div>
            <p className="text-xs text-stone-500 tabular-nums">
              <span className="font-mono text-stone-800">{resource.accessionCode}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>Goal {resource.sdgNumber}: {meta.title}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>{resource.sdgTarget}</span>
            </p>
            <h2
              id="dossier-title"
              className="mt-2 font-serif text-2xl font-medium text-stone-900 sm:text-3xl"
            >
              {resource.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close publication dossier"
            className="rounded-md border border-stone-300 bg-white p-2 text-stone-700 hover:bg-stone-100 cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {resource.imagePath && (
          <div className="mt-6 overflow-hidden rounded-md border border-stone-200 bg-[#EBE6DF]">
            <img
              src={resource.imagePath}
              alt={resource.title}
              referrerPolicy="no-referrer"
              className="max-h-72 w-full object-cover"
            />
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-8">
            <h3 className="font-serif text-lg font-medium text-stone-900">
              Abstract &amp; Methodology
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-stone-700">
              {resource.summary}
            </p>

            <div className="mt-6 border-y border-stone-200 py-5">
              <p className="text-xs font-medium text-stone-500">
                Key Empirical Finding
              </p>
              <blockquote className="mt-2 font-serif text-lg italic leading-relaxed text-stone-900">
                “{resource.keyTakeaway}”
              </blockquote>
            </div>
          </div>

          <aside className="md:col-span-4">
            <dl className="divide-y divide-stone-200 border-y border-stone-200 text-xs">
              <div className="py-2.5">
                <dt className="text-stone-500">Author / Lab</dt>
                <dd className="mt-0.5 font-medium text-stone-900">{resource.author}</dd>
              </div>
              <div className="py-2.5">
                <dt className="text-stone-500">Issuing Institution</dt>
                <dd className="mt-0.5 font-medium text-stone-900">{resource.sourceOrg}</dd>
              </div>
              <div className="py-2.5">
                <dt className="text-stone-500">Publication Year</dt>
                <dd className="mt-0.5 font-mono text-stone-900 tabular-nums">
                  {resource.publicationYear}
                </dd>
              </div>
              <div className="py-2.5">
                <dt className="text-stone-500">Document Format</dt>
                <dd className="mt-0.5 font-medium text-stone-900">
                  {resource.resourceType} · {resource.readMinutes} min
                </dd>
              </div>
            </dl>
          </aside>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-stone-200 pt-5">
          <button
            type="button"
            onClick={() => void onToggleSave(resource)}
            className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-medium cursor-pointer transition-colors duration-150 ${
              savedEntry
                ? 'border border-[#14532D] bg-[#F0FDF4] text-[#14532D]'
                : 'border border-stone-300 bg-white text-stone-900 hover:bg-stone-100'
            }`}
          >
            {savedEntry ? (
              <>
                <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                Saved in Reading List
              </>
            ) : (
              <>
                <Bookmark className="h-4 w-4" aria-hidden="true" />
                Save to Reading List
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onDraftPledge(resource)}
            className="inline-flex items-center gap-2 rounded-md bg-[#14532D] px-4 py-2 text-xs font-medium text-white hover:bg-[#166534] cursor-pointer"
          >
            Draft Pledge from Research
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
