import { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { TopBar, type ActiveTab } from './components/TopBar';
import { HeroSection } from './components/HeroSection';
import { CatalogView } from './components/CatalogView';
import { ResourceDossierModal } from './components/ResourceDossierModal';
import { ReadingListView } from './components/ReadingListView';
import { ImpactStudioView } from './components/ImpactStudioView';
import { SdgMatrixView } from './components/SdgMatrixView';
import {
  addReadingListItem,
  createPledge,
  deletePledge,
  deleteReadingListItem,
  fetchImpactAnalytics,
  fetchPledges,
  fetchReadingList,
  fetchResources,
  updatePledgeStatus,
  updateReadingListItem,
  type ActionCategory,
  type ImpactAnalyticsResponse,
  type ImpactPledge,
  type MetricUnit,
  type PledgeStatus,
  type ReadingListEntry,
  type ReadingPriority,
  type ReadingStatus,
  type SdgResource,
} from './lib/api';

function MeridianWorkspace() {
  const {
    user,
    loading: authLoading,
    authError,
    signInWithGoogle,
    signOutUser,
    getIdToken,
    clearAuthError,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<ActiveTab>('catalog');

  // Catalog state
  const [resources, setResources] = useState<SdgResource[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [selectedSdg, setSelectedSdg] = useState<number | null>(null);
  const [selectedType, setSelectedType] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeDossier, setActiveDossier] = useState<SdgResource | null>(null);

  // Reading list state
  const [readingEntries, setReadingEntries] = useState<ReadingListEntry[]>([]);
  const [readingLoading, setReadingLoading] = useState(false);
  const [readingError, setReadingError] = useState<string | null>(null);
  const [savingResourceId, setSavingResourceId] = useState<number | null>(null);

  // Impact pledges & analytics state
  const [publicPledges, setPublicPledges] = useState<ImpactPledge[]>([]);
  const [myPledges, setMyPledges] = useState<ImpactPledge[]>([]);
  const [pledgesLoading, setPledgesLoading] = useState(true);
  const [pledgesError, setPledgesError] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<ImpactAnalyticsResponse | null>(null);
  const [prefilledResource, setPrefilledResource] = useState<SdgResource | null>(null);

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const items = await fetchResources({
        sdg: selectedSdg ?? undefined,
        type: selectedType,
        q: searchQuery,
      });
      setResources(items);
    } catch (err) {
      setCatalogError(
        err instanceof Error ? err.message : 'Unable to load SDG catalog.'
      );
    } finally {
      setCatalogLoading(false);
    }
  }, [selectedSdg, selectedType, searchQuery]);

  const loadUserAndCommunityData = useCallback(async () => {
    setPledgesLoading(true);
    setPledgesError(null);
    setReadingError(null);

    try {
      const token = await getIdToken();
      const [pledgeData, analyticsData] = await Promise.all([
        fetchPledges(token),
        fetchImpactAnalytics(token),
      ]);
      setPublicPledges(pledgeData.publicPledges);
      setMyPledges(pledgeData.myPledges);
      setAnalytics(analyticsData);

      if (token) {
        setReadingLoading(true);
        const list = await fetchReadingList(token);
        setReadingEntries(list);
      } else {
        setReadingEntries([]);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to synchronize workspace data.';
      setPledgesError(message);
      setReadingError(message);
    } finally {
      setPledgesLoading(false);
      setReadingLoading(false);
    }
  }, [getIdToken]);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    if (!authLoading) {
      void loadUserAndCommunityData();
    }
  }, [authLoading, user, loadUserAndCommunityData]);

  const handleToggleSave = async (resource: SdgResource) => {
    if (!user) {
      await signInWithGoogle();
      return;
    }

    const token = await getIdToken();
    if (!token) return;

    setSavingResourceId(resource.id);
    setReadingError(null);
    try {
      const existing = readingEntries.find(
        (entry) => entry.resourceId === resource.id
      );
      if (existing) {
        await deleteReadingListItem(token, existing.id);
      } else {
        await addReadingListItem(token, {
          resourceId: resource.id,
          status: 'to_read',
          priority: 'standard',
        });
      }
      await loadUserAndCommunityData();
    } catch (err) {
      setReadingError(
        err instanceof Error ? err.message : 'Unable to update reading list.'
      );
    } finally {
      setSavingResourceId(null);
    }
  };

  const handleUpdateReadingEntry = async (
    entryId: number,
    patch: {
      status?: ReadingStatus;
      priority?: ReadingPriority;
      progressPercent?: number;
      notes?: string;
    }
  ) => {
    const token = await getIdToken();
    if (!token) return;
    await updateReadingListItem(token, entryId, patch);
    await loadUserAndCommunityData();
  };

  const handleRemoveReadingEntry = async (entryId: number) => {
    const token = await getIdToken();
    if (!token) return;
    await deleteReadingListItem(token, entryId);
    await loadUserAndCommunityData();
  };

  const handleCreatePledge = async (payload: {
    resourceId?: number | null;
    sdgNumber: number;
    sdgTarget: string;
    title: string;
    actionCategory: ActionCategory;
    metricValue: number;
    metricUnit: MetricUnit;
    isPublic: boolean;
  }) => {
    const token = await getIdToken();
    if (!token) {
      await signInWithGoogle();
      return;
    }
    await createPledge(token, payload);
    await loadUserAndCommunityData();
  };

  const handleTransitionPledge = async (
    pledgeId: number,
    status: PledgeStatus
  ) => {
    const token = await getIdToken();
    if (!token) return;
    await updatePledgeStatus(token, pledgeId, status);
    await loadUserAndCommunityData();
  };

  const handleDeletePledge = async (pledgeId: number) => {
    const token = await getIdToken();
    if (!token) return;
    await deletePledge(token, pledgeId);
    await loadUserAndCommunityData();
  };

  const handleDraftPledgeFromResource = (resource: SdgResource) => {
    setPrefilledResource(resource);
    setActiveDossier(null);
    setActiveTab('impact-studio');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-stone-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={user}
        authLoading={authLoading}
        onSignIn={signInWithGoogle}
        onSignOut={signOutUser}
      />

      {authError && (
        <div
          role="alert"
          className="border-b border-red-200 bg-red-50 px-6 py-3 text-xs text-red-900"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
            <span>{authError}</span>
            <button
              type="button"
              onClick={clearAuthError}
              className="underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeTab === 'catalog' && (
          <>
            <HeroSection
              resourceCount={resources.length || 10}
              analytics={analytics}
              onExploreCatalog={() => {
                document
                  .getElementById('archive-catalog')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
              onOpenImpactStudio={() => setActiveTab('impact-studio')}
            />
            <CatalogView
              resources={resources}
              loading={catalogLoading}
              error={catalogError}
              selectedSdg={selectedSdg}
              selectedType={selectedType}
              searchQuery={searchQuery}
              onSdgChange={setSelectedSdg}
              onTypeChange={setSelectedType}
              onSearchChange={setSearchQuery}
              readingEntries={readingEntries}
              onToggleSave={handleToggleSave}
              onOpenDossier={setActiveDossier}
              savingResourceId={savingResourceId}
            />
          </>
        )}

        {activeTab === 'reading-list' && (
          <ReadingListView
            user={user}
            entries={readingEntries}
            loading={readingLoading}
            error={readingError}
            onSignIn={signInWithGoogle}
            onBrowseCatalog={() => setActiveTab('catalog')}
            onUpdateEntry={handleUpdateReadingEntry}
            onRemoveEntry={handleRemoveReadingEntry}
            onDraftPledge={handleDraftPledgeFromResource}
          />
        )}

        {activeTab === 'impact-studio' && (
          <ImpactStudioView
            user={user}
            publicPledges={publicPledges}
            myPledges={myPledges}
            loading={pledgesLoading}
            error={pledgesError}
            prefilledResource={prefilledResource}
            onClearPrefill={() => setPrefilledResource(null)}
            onSignIn={signInWithGoogle}
            onCreatePledge={handleCreatePledge}
            onTransitionPledge={handleTransitionPledge}
            onDeletePledge={handleDeletePledge}
          />
        )}

        {activeTab === 'sdg-matrix' && (
          <SdgMatrixView
            analytics={analytics}
            loading={pledgesLoading}
            onSelectGoalForCatalog={(sdgNumber) => {
              setSelectedSdg(sdgNumber);
              setActiveTab('catalog');
            }}
          />
        )}
      </main>

      <ResourceDossierModal
        resource={activeDossier}
        savedEntry={
          activeDossier
            ? readingEntries.find((e) => e.resourceId === activeDossier.id)
            : undefined
        }
        onClose={() => setActiveDossier(null)}
        onToggleSave={handleToggleSave}
        onDraftPledge={handleDraftPledgeFromResource}
      />

      <footer className="border-t border-stone-200 bg-[#FBF9F5]">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-8 text-xs text-stone-500 sm:flex-row sm:items-center sm:justify-between lg:px-10">
          <p>
            Meridian 2030 · Aligned with the 17 United Nations Sustainable Development Goals
          </p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className="hover:text-stone-900 cursor-pointer"
            >
              Research Archive
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('impact-studio')}
              className="hover:text-stone-900 cursor-pointer"
            >
              Impact Pledge Studio
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('sdg-matrix')}
              className="hover:text-stone-900 cursor-pointer"
            >
              17-Goal Matrix
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MeridianWorkspace />
    </AuthProvider>
  );
}
