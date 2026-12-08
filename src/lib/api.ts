export interface SdgResource {
  id: number;
  accessionCode: string;
  title: string;
  author: string;
  publicationYear: number;
  sdgNumber: number;
  sdgTarget: string;
  resourceType: string;
  readMinutes: number;
  summary: string;
  keyTakeaway: string;
  sourceOrg: string;
  imagePath: string | null;
}

export type ReadingStatus = 'to_read' | 'in_progress' | 'completed';
export type ReadingPriority = 'essential' | 'standard';

export interface ReadingListEntry {
  id: number;
  userId: number;
  resourceId: number;
  status: ReadingStatus;
  priority: ReadingPriority;
  progressPercent: number;
  notes: string;
  updatedAt: string;
  createdAt: string;
  resource?: SdgResource;
}

export type ActionCategory =
  | 'Energy'
  | 'Mobility'
  | 'Circularity'
  | 'Watershed'
  | 'Education';

export type MetricUnit =
  | 'kg CO2e/yr'
  | 'kWh/yr'
  | 'L water/yr'
  | 'km cycled/yr'
  | 'kg waste/yr'
  | 'hours/yr';

export type PledgeStatus = 'planned' | 'active' | 'completed';

export interface ImpactPledge {
  id: number;
  userId: number;
  resourceId: number | null;
  sdgNumber: number;
  sdgTarget: string;
  title: string;
  actionCategory: ActionCategory;
  metricValue: number;
  metricUnit: MetricUnit;
  annualCo2eKg: number;
  status: PledgeStatus;
  isPublic: boolean;
  verifiedAt: string | null;
  createdAt: string;
  authorName?: string;
}

export interface SdgGoalSummary {
  sdgNumber: number;
  readingCount: number;
  completedReadingCount: number;
  pledgeCount: number;
  completedPledgeCount: number;
  totalCo2eKg: number;
}

export interface ImpactAnalyticsResponse {
  matrix: SdgGoalSummary[];
  summary: {
    communityPledgeCount: number;
    communityCo2eKg: number;
    personalPledgeCount: number;
    personalCo2eKg: number;
    readingSavedCount: number;
    readingCompletedCount: number;
  };
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error || `Request failed with status ${res.status}`);
  }
  return payload as T;
}

export async function fetchResources(params?: {
  sdg?: number;
  type?: string;
  q?: string;
}): Promise<SdgResource[]> {
  const search = new URLSearchParams();
  if (params?.sdg) search.set('sdg', String(params.sdg));
  if (params?.type && params.type !== 'All') search.set('type', params.type);
  if (params?.q && params.q.trim()) search.set('q', params.q.trim());

  const queryStr = search.toString();
  const data = await apiFetch<{ resources: SdgResource[] }>(
    `/api/resources${queryStr ? `?${queryStr}` : ''}`
  );
  return data.resources;
}

export async function fetchReadingList(token: string): Promise<ReadingListEntry[]> {
  const data = await apiFetch<{ entries: ReadingListEntry[] }>(
    '/api/reading-list',
    {},
    token
  );
  return data.entries;
}

export async function addReadingListItem(
  token: string,
  payload: {
    resourceId: number;
    status?: ReadingStatus;
    priority?: ReadingPriority;
    notes?: string;
  }
): Promise<ReadingListEntry> {
  const data = await apiFetch<{ entry: ReadingListEntry }>(
    '/api/reading-list',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
  return data.entry;
}

export async function updateReadingListItem(
  token: string,
  entryId: number,
  payload: {
    status?: ReadingStatus;
    priority?: ReadingPriority;
    progressPercent?: number;
    notes?: string;
  }
): Promise<ReadingListEntry> {
  const data = await apiFetch<{ entry: ReadingListEntry }>(
    `/api/reading-list/${entryId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
    token
  );
  return data.entry;
}

export async function deleteReadingListItem(
  token: string,
  entryId: number
): Promise<void> {
  await apiFetch<void>(
    `/api/reading-list/${entryId}`,
    { method: 'DELETE' },
    token
  );
}

export async function fetchPledges(token?: string | null): Promise<{
  publicPledges: ImpactPledge[];
  myPledges: ImpactPledge[];
}> {
  return apiFetch<{
    publicPledges: ImpactPledge[];
    myPledges: ImpactPledge[];
  }>('/api/pledges', {}, token);
}

export async function createPledge(
  token: string,
  payload: {
    resourceId?: number | null;
    sdgNumber: number;
    sdgTarget: string;
    title: string;
    actionCategory: ActionCategory;
    metricValue: number;
    metricUnit: MetricUnit;
    isPublic?: boolean;
  }
): Promise<ImpactPledge> {
  const data = await apiFetch<{ pledge: ImpactPledge }>(
    '/api/pledges',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
  return data.pledge;
}

export async function updatePledgeStatus(
  token: string,
  pledgeId: number,
  status: PledgeStatus
): Promise<ImpactPledge> {
  const data = await apiFetch<{ pledge: ImpactPledge }>(
    `/api/pledges/${pledgeId}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
    token
  );
  return data.pledge;
}

export async function deletePledge(
  token: string,
  pledgeId: number
): Promise<void> {
  await apiFetch<void>(
    `/api/pledges/${pledgeId}`,
    { method: 'DELETE' },
    token
  );
}

export async function fetchImpactAnalytics(
  token?: string | null
): Promise<ImpactAnalyticsResponse> {
  return apiFetch<ImpactAnalyticsResponse>(
    '/api/analytics/sdg-impact',
    {},
    token
  );
}

export function previewAnnualCo2eKg(
  metricValue: number,
  metricUnit: MetricUnit
): number {
  if (!Number.isFinite(metricValue) || metricValue <= 0) return 0;
  switch (metricUnit) {
    case 'kg CO2e/yr':
      return Math.round(metricValue);
    case 'kWh/yr':
      return Math.round(metricValue * 0.41);
    case 'km cycled/yr':
      return Math.round(metricValue * 0.192);
    case 'kg waste/yr':
      return Math.round(metricValue * 1.45);
    case 'L water/yr':
      return Math.max(1, Math.round(metricValue * 0.0018));
    case 'hours/yr':
      return Math.round(metricValue * 4.5);
  }
}
