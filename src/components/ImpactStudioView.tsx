import { useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { CheckCircle2, PlayCircle, Trash2 } from 'lucide-react';
import { getSdgMeta, SDG_GOALS } from '../data/sdgMeta';
import {
  previewAnnualCo2eKg,
  type ActionCategory,
  type ImpactPledge,
  type MetricUnit,
  type PledgeStatus,
  type SdgResource,
} from '../lib/api';

interface ImpactStudioViewProps {
  user: User | null;
  publicPledges: ImpactPledge[];
  myPledges: ImpactPledge[];
  loading: boolean;
  error: string | null;
  prefilledResource: SdgResource | null;
  onClearPrefill: () => void;
  onSignIn: () => void;
  onCreatePledge: (payload: {
    resourceId?: number | null;
    sdgNumber: number;
    sdgTarget: string;
    title: string;
    actionCategory: ActionCategory;
    metricValue: number;
    metricUnit: MetricUnit;
    isPublic: boolean;
  }) => Promise<void>;
  onTransitionPledge: (pledgeId: number, status: PledgeStatus) => Promise<void>;
  onDeletePledge: (pledgeId: number) => Promise<void>;
}

const CATEGORIES: ActionCategory[] = [
  'Energy',
  'Mobility',
  'Circularity',
  'Watershed',
  'Education',
];

const UNITS: MetricUnit[] = [
  'kWh/yr',
  'km cycled/yr',
  'kg waste/yr',
  'L water/yr',
  'hours/yr',
  'kg CO2e/yr',
];

const STATUS_DISPLAY: Record<PledgeStatus, string> = {
  planned: 'Planned',
  active: 'Active',
  completed: 'Verified Complete',
};

export function ImpactStudioView({
  user,
  publicPledges,
  myPledges,
  loading,
  error,
  prefilledResource,
  onClearPrefill,
  onSignIn,
  onCreatePledge,
  onTransitionPledge,
  onDeletePledge,
}: ImpactStudioViewProps) {
  const [sdgNumber, setSdgNumber] = useState(13);
  const [sdgTarget, setSdgTarget] = useState('Target 13.2');
  const [title, setTitle] = useState('');
  const [actionCategory, setActionCategory] = useState<ActionCategory>('Energy');
  const [metricValue, setMetricValue] = useState(1200);
  const [metricUnit, setMetricUnit] = useState<MetricUnit>('kWh/yr');
  const [isPublic, setIsPublic] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    if (prefilledResource) {
      setSdgNumber(prefilledResource.sdgNumber);
      setSdgTarget(prefilledResource.sdgTarget);
      setTitle(`Apply findings from ${prefilledResource.accessionCode}: ${prefilledResource.title.slice(0, 65)}`);
    }
  }, [prefilledResource]);

  const estimatedCo2eKg = previewAnnualCo2eKg(metricValue, metricUnit);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!user) {
      onSignIn();
      return;
    }
    setSubmitting(true);
    try {
      await onCreatePledge({
        resourceId: prefilledResource?.id ?? null,
        sdgNumber,
        sdgTarget,
        title,
        actionCategory,
        metricValue,
        metricUnit,
        isPublic,
      });
      setTitle('');
      onClearPrefill();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to save pledge.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-6 py-12 lg:px-10">
      <div className="border-b border-stone-200 pb-8">
        <p className="text-xs font-medium text-stone-500">
          Advanced Feature · Quantified SDG Action Engine
        </p>
        <h2 className="mt-1.5 font-serif text-3xl font-medium text-stone-900">
          Impact Pledge Simulator &amp; Community Ledger
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-600">
          Model annual emissions abatement across electricity, active mobility,
          circular waste diversion, watershed stewardship, and civic literacy, then
          commit verified pledges to PostgreSQL.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left: Simulator & Pledge Form */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleSubmit}
            className="rounded-lg border border-stone-200 bg-white p-6"
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <h3 className="font-serif text-xl font-medium text-stone-900">
                Simulate &amp; Commit Pledge
              </h3>
              {prefilledResource && (
                <button
                  type="button"
                  onClick={onClearPrefill}
                  className="text-xs text-stone-500 underline hover:text-stone-900 cursor-pointer"
                >
                  Clear Linked Monograph
                </button>
              )}
            </div>

            {prefilledResource && (
              <p className="mt-3 rounded-md border border-stone-200 bg-[#FBF9F5] px-3 py-2 text-xs text-stone-700">
                Linked research: <span className="font-mono">{prefilledResource.accessionCode}</span>
              </p>
            )}

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="pledge-sdg"
                  className="block text-xs font-medium text-stone-700"
                >
                  UN Sustainable Development Goal
                </label>
                <select
                  id="pledge-sdg"
                  value={sdgNumber}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    setSdgNumber(num);
                    setSdgTarget(getSdgMeta(num).defaultTarget);
                  }}
                  className="mt-1.5 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-[#14532D] focus:outline-none"
                >
                  {SDG_GOALS.map((goal) => (
                    <option key={goal.number} value={goal.number}>
                      Goal {String(goal.number).padStart(2, '0')} — {goal.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="pledge-target"
                    className="block text-xs font-medium text-stone-700"
                  >
                    SDG Target Code
                  </label>
                  <input
                    id="pledge-target"
                    type="text"
                    required
                    value={sdgTarget}
                    onChange={(e) => setSdgTarget(e.target.value)}
                    placeholder="Target 13.2"
                    className="mt-1.5 w-full rounded-md border border-stone-300 bg-white px-3 py-2 font-mono text-sm text-stone-900 focus:border-[#14532D] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="pledge-category"
                    className="block text-xs font-medium text-stone-700"
                  >
                    Action Domain
                  </label>
                  <select
                    id="pledge-category"
                    value={actionCategory}
                    onChange={(e) =>
                      setActionCategory(e.target.value as ActionCategory)
                    }
                    className="mt-1.5 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-[#14532D] focus:outline-none"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="pledge-title"
                  className="block text-xs font-medium text-stone-700"
                >
                  Measurable Action Title
                </label>
                <input
                  id="pledge-title"
                  type="text"
                  required
                  minLength={4}
                  maxLength={160}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Shift residential workshop to 100% solar microgrid"
                  className="mt-1.5 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#14532D] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="pledge-value"
                    className="block text-xs font-medium text-stone-700"
                  >
                    Annual Target Volume
                  </label>
                  <input
                    id="pledge-value"
                    type="number"
                    min={1}
                    max={10000000}
                    required
                    value={metricValue}
                    onChange={(e) => setMetricValue(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-md border border-stone-300 bg-white px-3 py-2 font-mono text-sm text-stone-900 tabular-nums focus:border-[#14532D] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="pledge-unit"
                    className="block text-xs font-medium text-stone-700"
                  >
                    Measurement Unit
                  </label>
                  <select
                    id="pledge-unit"
                    value={metricUnit}
                    onChange={(e) => setMetricUnit(e.target.value as MetricUnit)}
                    className="mt-1.5 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-[#14532D] focus:outline-none"
                  >
                    {UNITS.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Live modeled impact preview */}
              <div className="rounded-md border border-stone-200 bg-[#F3EFE6] p-4">
                <p className="text-xs text-stone-600">
                  Modeled Annual Emissions Abatement
                </p>
                <p className="mt-1 font-mono text-2xl font-medium text-[#14532D] tabular-nums">
                  {estimatedCo2eKg.toLocaleString()} kg CO2e / yr
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  Converted using standardized IPCC / UNEP lifecycle factors.
                </p>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="h-4 w-4 rounded border-stone-300 accent-[#14532D]"
                />
                Publish this commitment to the public SDG Community Ledger
              </label>

              {formError && (
                <p role="alert" className="text-xs text-red-700">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-md bg-[#14532D] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#166534] disabled:opacity-60 cursor-pointer transition-colors duration-150"
              >
                {user
                  ? submitting
                    ? 'Recording Pledge...'
                    : 'Commit SDG Impact Pledge'
                  : 'Sign in with Google to Commit'}
              </button>
            </div>
          </form>
        </div>

        {/* Right: Personal & Public Ledger */}
        <div className="space-y-8 lg:col-span-7">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
            >
              {error}
            </div>
          )}

          {/* User's personal pledges */}
          <div>
            <h3 className="font-serif text-xl font-medium text-stone-900">
              Your Active Commitments
            </h3>
            {!user ? (
              <div className="mt-3 rounded-lg border border-stone-200 bg-white p-6 text-sm text-stone-600">
                Sign in with Google to track personal pledge milestones and verify
                completed targets.
              </div>
            ) : loading ? (
              <div className="mt-3 h-28 animate-pulse rounded-lg border border-stone-200 bg-[#F3EFE6]" />
            ) : myPledges.length === 0 ? (
              <div className="mt-3 rounded-lg border border-stone-200 bg-white p-6 text-sm text-stone-600">
                You have not committed a pledge yet. Use the simulator on the left
                to model and record your first measurable SDG action.
              </div>
            ) : (
              <div className="mt-3 divide-y divide-stone-200 border border-stone-200 rounded-lg bg-white">
                {myPledges.map((pledge) => {
                  const meta = getSdgMeta(pledge.sdgNumber);
                  const isBusy = busyId === pledge.id;
                  return (
                    <div
                      key={pledge.id}
                      className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 tabular-nums">
                          <span className="font-mono text-stone-800">
                            SDG {pledge.sdgNumber} · {pledge.sdgTarget}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{meta.shortTitle}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-stone-800">
                            Status: {STATUS_DISPLAY[pledge.status]}
                          </span>
                        </div>
                        <p className="mt-1 font-serif text-lg font-medium text-stone-900">
                          {pledge.title}
                        </p>
                        <p className="mt-1 font-mono text-xs text-[#14532D] tabular-nums">
                          {pledge.metricValue.toLocaleString()} {pledge.metricUnit} →{' '}
                          {pledge.annualCo2eKg.toLocaleString()} kg CO2e/yr
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {pledge.status === 'planned' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              setBusyId(pledge.id);
                              try {
                                await onTransitionPledge(pledge.id, 'active');
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-100 cursor-pointer whitespace-nowrap"
                          >
                            <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            Activate
                          </button>
                        )}
                        {pledge.status !== 'completed' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              setBusyId(pledge.id);
                              try {
                                await onTransitionPledge(pledge.id, 'completed');
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-md bg-[#14532D] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#166534] cursor-pointer whitespace-nowrap"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Verify Complete
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isBusy}
                          aria-label={`Delete pledge ${pledge.title}`}
                          onClick={async () => {
                            setBusyId(pledge.id);
                            try {
                              await onDeletePledge(pledge.id);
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
                  );
                })}
              </div>
            )}
          </div>

          {/* Public community ledger */}
          <div>
            <h3 className="font-serif text-xl font-medium text-stone-900">
              Community Pledge Ledger
            </h3>
            {loading ? (
              <div className="mt-3 h-32 animate-pulse rounded-lg border border-stone-200 bg-[#F3EFE6]" />
            ) : publicPledges.length === 0 ? (
              <div className="mt-3 rounded-lg border border-stone-200 bg-white p-6 text-sm text-stone-600">
                No public pledges recorded yet. Be the first researcher to publish a
                quantified SDG commitment.
              </div>
            ) : (
              <div className="mt-3 overflow-x-auto rounded-lg border border-stone-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-stone-200 bg-[#FBF9F5] text-stone-500">
                    <tr>
                      <th className="px-4 py-3 font-medium">Goal</th>
                      <th className="px-4 py-3 font-medium">Commitment</th>
                      <th className="px-4 py-3 font-medium">Contributor</th>
                      <th className="px-4 py-3 font-medium text-right">Annual Impact</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {publicPledges.map((pledge) => (
                      <tr key={pledge.id} className="hover:bg-[#FBF9F5]">
                        <td className="px-4 py-3 font-mono text-stone-800 whitespace-nowrap tabular-nums">
                          SDG {String(pledge.sdgNumber).padStart(2, '0')} · {pledge.sdgTarget}
                        </td>
                        <td className="px-4 py-3 text-stone-900">
                          <span className="font-medium">{pledge.title}</span>
                          <span className="block text-stone-500">
                            {pledge.actionCategory} · {STATUS_DISPLAY[pledge.status]}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-stone-600 whitespace-nowrap">
                          {pledge.authorName || 'Researcher'}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-medium text-[#14532D] whitespace-nowrap tabular-nums">
                          {pledge.annualCo2eKg.toLocaleString()} kg CO2e
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
