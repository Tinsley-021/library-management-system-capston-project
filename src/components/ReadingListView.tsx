import { useState } from 'react';
import type { User } from 'firebase/auth';
import { ArrowUpRight, Check, Trash2 } from 'lucide-react';
import { getSdgMeta } from '../data/sdgMeta';
import type {
  ReadingListEntry,
  ReadingPriority,
  ReadingStatus,
  SdgResource,
} from '../lib/api';

interface ReadingListViewProps {
  user: User | null;
  entries: ReadingListEntry[];
  loading: boolean;
  error: string | null;
  onSignIn: () => void;
  onBrowseCatalog: () => void;
  onUpdateEntry: (
    entryId: number,
    patch: {
      status?: ReadingStatus;
      priority?: ReadingPriority;
      progressPercent?: number;
      notes?: string;
    }
  ) => Promise<void>;
  onRemoveEntry: (entryId: number) => Promise<void>;
  onDraftPledge: (resource: SdgResource) => void;
}

const STATUS_LABELS: Record<ReadingStatus, string> = {
  to_read: 'To Read',
  in_progress: 'In Progress',
  completed: 'Completed',
};

export function ReadingListView({
  user,
  entries,
  loading,
  error,
  onSignIn,
  onBrowseCatalog,
  onUpdateEntry,
  onRemoveEntry,
  onDraftPledge,
}: ReadingListViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | ReadingStatus>('all');
  const [editingNotesId, setEditingNotesId] = useState<number | null>(null);
  const [draftNotes, setDraftNotes] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  if (!user) {
    return (
      <section className="mx-auto max-w-5xl px-6 py-14 lg:px-10">
        <div className="rounded-lg border border-stone-200 bg-white p-8 sm:p-12">
          <p className="text-xs font-medium text-stone-500">
            Synchronized Research Queue
          </p>
          <h2 className="mt-2 font-serif text-3xl font-medium text-stone-900">
            Sign in to organize your SDG Reading List
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stone-600">
            Save UN Sustainable Development Goal monographs, track completion
            percentages, record synthesis notes, and link completed readings to
            quantified impact pledges in PostgreSQL.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onSignIn}
              className="rounded-md bg-[#14532D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#166534] cursor-pointer"
            >
              Sign in with Google
            </button>
            <button
              type="button"
              onClick={onBrowseCatalog}
              className="rounded-md border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100 cursor-pointer"
            >
              Browse Archive
            </button>
          </div>
        </div>
      </section>
    );
  }

  const filtered =
    statusFilter === 'all'
      ? entries
      : entries.filter((item) => item.status === statusFilter);

  const completedCount = entries.filter((e) => e.status === 'completed').length;
  const avgProgress =
    entries.length > 0
      ? Math.round(
          entries.reduce((acc, e) => acc + e.progressPercent, 0) / entries.length
        )
      : 0;

  return (
    <section className="mx-auto max-w-7xl px-6 py-12 lg:px-10">
      <div className="flex flex-col gap-6 border-b border-stone-200 pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-stone-500">
            Personal Research Queue · Synchronized
          </p>
          <h2 className="mt-1.5 font-serif text-3xl font-medium text-stone-900">
            Your SDG Reading List
          </h2>
          <p className="mt-2 text-sm text-stone-600 tabular-nums">
            {entries.length} saved · {completedCount} completed · {avgProgress}% average progress
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter reading list by status"
          className="flex items-center gap-1 rounded-md border border-stone-200 bg-[#F3EFE6] p-1 overflow-x-auto"
        >
          {(['all', 'to_read', 'in_progress', 'completed'] as const).map((tab) => {
            const active = statusFilter === tab;
            const label = tab === 'all' ? 'All Saved' : STATUS_LABELS[tab];
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                  active
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {label}
              </button>
            );
          })}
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
        <div className="mt-8 space-y-4">
          {[1, 2, 3].map((row) => (
            <div
              key={row}
              className="h-28 animate-pulse rounded-lg border border-stone-200 bg-[#F3EFE6]"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-10 rounded-lg border border-stone-200 bg-white p-10 text-center">
          <p className="font-serif text-xl text-stone-900">
            {entries.length === 0
              ? 'Your reading list is currently empty'
              : 'No items in this reading stage'}
          </p>
          <p className="mt-2 text-sm text-stone-600">
            Save publications from the SDG archive to track progress and annotate takeaways.
          </p>
          <button
            type="button"
            onClick={onBrowseCatalog}
            className="mt-5 rounded-md bg-[#14532D] px-4 py-2 text-xs font-medium text-white hover:bg-[#166534] cursor-pointer"
          >
            Browse SDG Catalog
          </button>
        </div>
      ) : (
        <div className="mt-6 divide-y divide-stone-200 border-y border-stone-200 bg-white">
          {filtered.map((entry) => {
            const resource = entry.resource;
            if (!resource) return null;
            const meta = getSdgMeta(resource.sdgNumber);
            const isBusy = busyId === entry.id;
            const isEditingNotes = editingNotesId === entry.id;

            return (
              <div key={entry.id} className="p-6">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 tabular-nums">
                      <span className="font-mono text-stone-700">
                        {resource.accessionCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>SDG {resource.sdgNumber}: {meta.shortTitle}</span>
                      <span aria-hidden="true">·</span>
                      <span>{resource.sdgTarget}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-stone-800">
                        Priority: {entry.priority === 'essential' ? 'Essential' : 'Standard'}
                      </span>
                    </div>

                    <h3 className="mt-1.5 font-serif text-xl font-medium text-stone-900">
                      {resource.title}
                    </h3>
                    <p className="mt-1 text-xs text-stone-500">
                      {resource.author} · {resource.readMinutes} min read
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <select
                      aria-label={`Reading status for ${resource.title}`}
                      disabled={isBusy}
                      value={entry.status}
                      onChange={async (e) => {
                        setBusyId(entry.id);
                        try {
                          await onUpdateEntry(entry.id, {
                            status: e.target.value as ReadingStatus,
                          });
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-800"
                    >
                      <option value="to_read">To Read</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={async () => {
                        setBusyId(entry.id);
                        try {
                          await onUpdateEntry(entry.id, {
                            priority:
                              entry.priority === 'essential'
                                ? 'standard'
                                : 'essential',
                          });
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {entry.priority === 'essential'
                        ? 'Mark Standard'
                        : 'Mark Essential'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onDraftPledge(resource)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#14532D] bg-[#F0FDF4] px-3 py-1.5 text-xs font-medium text-[#14532D] hover:bg-[#DCFCE7] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Log Pledge
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      aria-label={`Remove ${resource.title} from reading list`}
                      onClick={async () => {
                        setBusyId(entry.id);
                        try {
                          await onRemoveEntry(entry.id);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="rounded-md border border-stone-200 p-1.5 text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Progress slider + Notes */}
                <div className="mt-5 flex flex-col gap-4 border-t border-stone-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3 w-full sm:max-w-xs">
                    <label
                      htmlFor={`progress-${entry.id}`}
                      className="text-xs text-stone-500 whitespace-nowrap"
                    >
                      Progress
                    </label>
                    <input
                      id={`progress-${entry.id}`}
                      type="range"
                      min={0}
                      max={100}
                      step={10}
                      disabled={isBusy}
                      value={entry.progressPercent}
                      onChange={async (e) => {
                        const nextPct = Number(e.target.value);
                        setBusyId(entry.id);
                        try {
                          await onUpdateEntry(entry.id, {
                            progressPercent: nextPct,
                          });
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="w-full accent-[#14532D] cursor-pointer"
                    />
                    <span className="font-mono text-xs font-medium text-stone-800 tabular-nums w-10 text-right">
                      {entry.progressPercent}%
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    {!isEditingNotes ? (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNotesId(entry.id);
                          setDraftNotes(entry.notes);
                        }}
                        className="text-xs font-medium text-stone-700 underline decoration-stone-300 underline-offset-4 hover:text-stone-900 cursor-pointer"
                      >
                        {entry.notes ? 'Edit Research Notes' : 'Add Research Notes'}
                      </button>
                    ) : null}
                  </div>
                </div>

                {entry.notes && !isEditingNotes && (
                  <p className="mt-3 rounded-md bg-[#FBF9F5] px-3.5 py-2.5 text-xs leading-relaxed text-stone-700 border border-stone-200">
                    {entry.notes}
                  </p>
                )}

                {isEditingNotes && (
                  <div className="mt-3 space-y-2">
                    <textarea
                      rows={3}
                      value={draftNotes}
                      onChange={(e) => setDraftNotes(e.target.value)}
                      placeholder="Summarize policy insights, citations, or local implementation ideas..."
                      className="w-full rounded-md border border-stone-300 bg-white p-3 text-sm text-stone-900 focus:border-[#14532D] focus:outline-none"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setBusyId(entry.id);
                          try {
                            await onUpdateEntry(entry.id, { notes: draftNotes });
                            setEditingNotesId(null);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-md bg-[#14532D] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#166534] cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Save Notes
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingNotesId(null)}
                        className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
