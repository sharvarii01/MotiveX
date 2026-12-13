import { useEffect, useState } from 'react';
import {
  FileText,
  Film,
  Gavel,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { TooltipProvider } from '@/components/ui/tooltip';
import type {
  AccusationResult,
  InterrogateResponse,
  SerializedSessionState,
  SessionSnapshot,
} from '../shared/types.js';
import { DossierPanel } from './components/DossierPanel.js';
import { InterrogationPanel } from './components/InterrogationPanel.js';
import {
  AccusationModal,
  DemoVideoModal,
  PromptInspectorModal,
} from './components/Modals.js';
import { SuspectRoster } from './components/SuspectRoster.js';

export default function App() {
  const [session, setSession] = useState<SessionSnapshot | null>(null);
  const [selectedSuspectId, setSelectedSuspectId] = useState<string>('toby');
  const [selectedEvidenceId, setSelectedEvidenceId] = useState<string>('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAccuseModal, setShowAccuseModal] = useState(false);
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [mobileRosterOpen, setMobileRosterOpen] = useState(false);
  const [mobileDossierOpen, setMobileDossierOpen] = useState(false);
  const [inspectedPrompt, setInspectedPrompt] = useState<{
    name: string;
    prompt: string;
  } | null>(null);

  const toSavedState = (snap: SessionSnapshot): SerializedSessionState => {
    const suspectStates: SerializedSessionState['suspectStates'] = {};
    for (const s of snap.suspects) {
      suspectStates[s.id] = s.state;
    }
    return {
      sessionId: snap.sessionId,
      suspectStates,
      discoveredEvidenceIds: snap.discoveredEvidence.map((e) => e.id),
      messagesBySuspect: snap.messagesBySuspect,
      accusationResult: snap.accusationResult,
    };
  };

  const persistSnapshot = (snap: SessionSnapshot) => {
    localStorage.setItem('motivex_session_id', snap.sessionId);
    localStorage.setItem(
      'motivex_saved_state',
      JSON.stringify(toSavedState(snap))
    );
  };

  const loadSavedState = (): SerializedSessionState | undefined => {
    try {
      const raw = localStorage.getItem('motivex_saved_state');
      if (!raw) return undefined;
      return JSON.parse(raw) as SerializedSessionState;
    } catch {
      return undefined;
    }
  };

  const initSession = async (forceNew = false) => {
    setError(null);
    const savedId = forceNew ? null : localStorage.getItem('motivex_session_id');
    const savedState = forceNew ? undefined : loadSavedState();
    const res = await fetch('/api/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: savedId ?? undefined,
        savedState,
        forceNew,
      }),
    });
    if (!res.ok) {
      throw new Error('Failed to initialize MotiveX investigation session.');
    }
    const data = (await res.json()) as SessionSnapshot;
    persistSnapshot(data);
    setSession(data);
    if (!data.suspects.some((s) => s.id === selectedSuspectId)) {
      setSelectedSuspectId(data.suspects[0]?.id ?? 'toby');
    }
    setSelectedEvidenceId('');
    if (forceNew) {
      toast.success('Started a fresh investigation session.');
    }
  };

  useEffect(() => {
    void initSession(false).catch((e) =>
      setError(e instanceof Error ? e.message : 'Connection failed.')
    );
  }, []);

  const handleSendMessage = async (
    message: string,
    evidenceId?: string,
    reopenApproach?: 'calm' | 'confront'
  ) => {
    if (!session) return;
    setIsSending(true);
    setError(null);

    const activeSuspectId = selectedSuspectId;
    const savedState = toSavedState(session);
    const optimisticDetectiveMsg = {
      id: `opt_${Date.now()}`,
      suspectId: activeSuspectId,
      sender: 'detective' as const,
      text: message,
      timestamp: new Date().toISOString(),
      presentedEvidenceId: evidenceId,
    };

    setSession((prev) =>
      prev
        ? {
            ...prev,
            messagesBySuspect: {
              ...prev.messagesBySuspect,
              [activeSuspectId]: [
                ...(prev.messagesBySuspect[activeSuspectId] ?? []),
                optimisticDetectiveMsg,
              ],
            },
          }
        : prev
    );

    try {
      const res = await fetch('/api/interrogate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: session.sessionId,
          suspectId: activeSuspectId,
          message,
          evidenceId,
          reopenApproach,
          savedState,
        }),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || 'Interrogation request failed.');
      }

      const data = (await res.json()) as InterrogateResponse;
      setSelectedEvidenceId('');

      if (data.revealedSecrets.length > 0) {
        toast.success(
          `Secret revealed: ${data.revealedSecrets.map((s) => s.title).join(', ')}`
        );
      }
      if (data.unlockedEvidence.length > 0) {
        toast.info(
          `Evidence added: ${data.unlockedEvidence.map((e) => e.title).join(', ')}`
        );
      }

      setSession((prev) => {
        if (!prev) return prev;
        const existingEvidenceIds = new Set(
          prev.discoveredEvidence.map((e) => e.id)
        );
        const mergedEvidence = [...prev.discoveredEvidence];
        for (const ev of data.unlockedEvidence) {
          if (!existingEvidenceIds.has(ev.id)) {
            mergedEvidence.push(ev);
          }
        }

        const updated: SessionSnapshot = {
          ...prev,
          engineMode: data.engineUsed,
          progress: data.progress,
          discoveredEvidence: mergedEvidence,
          suspects: prev.suspects.map((s) => {
            if (s.id !== activeSuspectId) return s;
            const existingSecIds = new Set(s.revealedSecrets.map((r) => r.id));
            const mergedSecrets = [...s.revealedSecrets];
            for (const sec of data.revealedSecrets) {
              if (!existingSecIds.has(sec.id)) {
                mergedSecrets.push(sec);
              }
            }
            return {
              ...s,
              state: data.suspectState,
              revealedSecrets: mergedSecrets,
            };
          }),
          messagesBySuspect: {
            ...prev.messagesBySuspect,
            [activeSuspectId]: [
              ...(prev.messagesBySuspect[activeSuspectId] ?? []),
              data.reply,
            ],
          },
        };
        persistSnapshot(updated);
        return updated;
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Interrogation failed.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSending(false);
    }
  };

  const handleInspectPrompt = async () => {
    if (!session) return;
    const suspect = session.suspects.find((s) => s.id === selectedSuspectId);
    if (!suspect) return;

    const res = await fetch(
      `/api/session/${session.sessionId}/prompt/${suspect.id}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ savedState: toSavedState(session) }),
      }
    );
    if (!res.ok) return;
    const data = (await res.json()) as { systemPrompt: string };
    setInspectedPrompt({ name: suspect.name, prompt: data.systemPrompt });
  };

  const handleAccuse = async (suspectId: string, reasoning: string) => {
    if (!session) return;
    const res = await fetch('/api/accuse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: session.sessionId,
        suspectId,
        reasoning,
        savedState: toSavedState(session),
      }),
    });
    if (!res.ok) return;
    const result = (await res.json()) as AccusationResult;
    setSession((prev) => {
      if (!prev) return prev;
      const updated: SessionSnapshot = {
        ...prev,
        accusationResult: result,
      };
      persistSnapshot(updated);
      return updated;
    });
    if (result.correct) {
      toast.success(result.verdictTitle);
    } else {
      toast.error(result.verdictTitle);
    }
  };

  if (!session) {
    return (
      <div className="flex h-screen items-center justify-center bg-white p-6">
        {error ? (
          <Alert variant="destructive" className="max-w-md">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : (
          <div className="w-full max-w-md space-y-3">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        )}
      </div>
    );
  }

  const activeSuspect =
    session.suspects.find((s) => s.id === selectedSuspectId) ??
    session.suspects[0];
  const activeMessages = session.messagesBySuspect[activeSuspect.id] ?? [];

  return (
    <TooltipProvider>
      <div className="flex h-screen flex-col overflow-hidden bg-white text-gray-900">
        <Toaster position="top-right" richColors />

        {/* Clean White Enterprise Top Navigation */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 py-2.5 sm:px-5">
          <div className="flex items-center gap-3">
            {/* Mobile Roster Trigger */}
            <Sheet open={mobileRosterOpen} onOpenChange={setMobileRosterOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="lg:hidden h-8 w-8"
                  aria-label="Open suspects"
                >
                  <Users className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0">
                <SheetHeader>
                  <SheetTitle>Suspects</SheetTitle>
                </SheetHeader>
                <div className="flex-1 min-h-0 overflow-hidden">
                  <SuspectRoster
                    suspects={session.suspects}
                    selectedSuspectId={activeSuspect.id}
                    onSelect={(id) => {
                      setSelectedSuspectId(id);
                      setMobileRosterOpen(false);
                    }}
                  />
                </div>
              </SheetContent>
            </Sheet>

            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-gray-900 text-sm font-bold text-white">
              M
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-semibold text-gray-900 sm:text-base">
                  MotiveX
                </h1>
                <span className="hidden text-xs text-slate-400 sm:inline">/</span>
                <span className="hidden text-xs font-medium text-slate-600 sm:inline">
                  {session.caseOverview.title}
                </span>
              </div>
              <p className="hidden text-[11px] text-slate-500 md:block">
                {session.caseOverview.tagline}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={session.engineMode === 'gemini' ? 'success' : 'secondary'}
              className="hidden sm:inline-flex"
            >
              {session.engineMode === 'gemini' ? (
                <>
                  <Sparkles className="h-3 w-3" />
                  Gemini AI ({session.geminiModel})
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3 w-3" />
                  Local Personality Engine
                </>
              )}
            </Badge>

            <Badge variant="outline" className="font-normal">
              Evidence:{' '}
              <strong className="ml-1 font-semibold text-gray-900">
                {session.progress.discoveredEvidenceCount}/
                {session.progress.totalEvidenceCount}
              </strong>
            </Badge>

            <Badge variant="outline" className="hidden sm:inline-flex font-normal">
              Secrets:{' '}
              <strong className="ml-1 font-semibold text-gray-900">
                {session.progress.revealedSecretsCount}/
                {session.progress.totalSecretsCount}
              </strong>
            </Badge>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowDemoModal(true)}
            >
              <Film className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Watch Demo</span>
            </Button>

            <Button size="sm" onClick={() => setShowAccuseModal(true)}>
              <Gavel className="h-3.5 w-3.5" />
              {session.accusationResult ? 'View Verdict' : 'Accuse Culprit'}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => void initSession(true)}
              title="Start a fresh investigation"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Reset</span>
            </Button>

            {/* Mobile/Tablet Dossier Trigger */}
            <Sheet open={mobileDossierOpen} onOpenChange={setMobileDossierOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="xl:hidden h-8 w-8"
                  aria-label="Open dossier"
                >
                  <FileText className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="p-0">
                <SheetHeader>
                  <SheetTitle>Case Dossier & Evidence</SheetTitle>
                </SheetHeader>
                <div className="flex-1 min-h-0 overflow-hidden">
                  <DossierPanel
                    caseOverview={session.caseOverview}
                    suspect={activeSuspect}
                    discoveredEvidence={session.discoveredEvidence}
                    allEvidenceCount={session.allEvidenceCount}
                    selectedEvidenceId={selectedEvidenceId}
                    onAttachEvidence={(id) => {
                      setSelectedEvidenceId(id);
                      setMobileDossierOpen(false);
                    }}
                  />
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </header>

        {error && (
          <div className="border-b border-red-200 bg-red-50 px-5 py-2 text-xs text-red-800">
            {error}
          </div>
        )}

        {/* 3-Column Enterprise Workspace */}
        <main className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[290px_1fr] xl:grid-cols-[290px_1fr_360px]">
          <aside className="hidden min-h-0 border-r border-gray-200 lg:block">
            <SuspectRoster
              suspects={session.suspects}
              selectedSuspectId={activeSuspect.id}
              onSelect={setSelectedSuspectId}
            />
          </aside>

          <div className="min-h-0 min-w-0">
            <InterrogationPanel
              suspect={activeSuspect}
              messages={activeMessages}
              discoveredEvidence={session.discoveredEvidence}
              selectedEvidenceId={selectedEvidenceId}
              onSelectEvidence={setSelectedEvidenceId}
              onSendMessage={handleSendMessage}
              onInspectPrompt={() => void handleInspectPrompt()}
              isSending={isSending}
            />
          </div>

          <aside className="hidden min-h-0 border-l border-gray-200 xl:block">
            <DossierPanel
              caseOverview={session.caseOverview}
              suspect={activeSuspect}
              discoveredEvidence={session.discoveredEvidence}
              allEvidenceCount={session.allEvidenceCount}
              selectedEvidenceId={selectedEvidenceId}
              onAttachEvidence={setSelectedEvidenceId}
            />
          </aside>
        </main>

        {showAccuseModal && (
          <AccusationModal
            suspects={session.suspects}
            existingResult={session.accusationResult}
            onClose={() => setShowAccuseModal(false)}
            onSubmitAccusation={handleAccuse}
            onResetGame={async () => {
              setShowAccuseModal(false);
              await initSession(true);
            }}
          />
        )}

        {inspectedPrompt && (
          <PromptInspectorModal
            suspectName={inspectedPrompt.name}
            systemPrompt={inspectedPrompt.prompt}
            onClose={() => setInspectedPrompt(null)}
          />
        )}

        {showDemoModal && (
          <DemoVideoModal onClose={() => setShowDemoModal(false)} />
        )}
      </div>
    </TooltipProvider>
  );
}
