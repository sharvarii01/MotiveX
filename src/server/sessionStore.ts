import crypto from 'node:crypto';
import type {
  AccusationResult,
  ChatMessage,
  EvidenceItem,
  InterrogateRequest,
  InterrogateResponse,
  InvestigationProgress,
  SerializedSessionState,
  SessionSnapshot,
  SuspectDynamicState,
  SuspectProfile,
} from '../shared/types.js';
import { buildSuspectSystemPrompt } from './engine/promptBuilder.js';
import { runSuspectTurn } from './engine/responseEngine.js';
import { updateSuspectState } from './engine/stateEngine.js';
import { analyzeDetectiveInput } from './engine/toneAnalyzer.js';
import {
  CASE_OVERVIEW,
  EVIDENCE_ITEMS,
  SUSPECT_PROFILES,
} from './mystery/caseData.js';

interface GameSession {
  sessionId: string;
  suspectStates: Record<string, SuspectDynamicState>;
  discoveredEvidenceIds: string[];
  messagesBySuspect: Record<string, ChatMessage[]>;
  accusationResult?: AccusationResult;
  lastEngineUsed: 'gemini' | 'local-simulation';
}

const sessions = new Map<string, GameSession>();
const evidenceMap = new Map<string, EvidenceItem>(
  EVIDENCE_ITEMS.map((item) => [item.id, item])
);
const suspectMap = new Map<string, SuspectProfile>(
  SUSPECT_PROFILES.map((s) => [s.id, s])
);

function createInitialState(profile: SuspectProfile): SuspectDynamicState {
  return {
    suspectId: profile.id,
    composure: profile.initialState.composure,
    trust: profile.initialState.trust,
    defensiveness: profile.initialState.defensiveness,
    stress: profile.initialState.stress,
    mood: profile.initialState.mood,
    conversationEnded: false,
    questionCount: 0,
    suspiciousStreak: 0,
    politeStreak: 0,
    revealedSecretIds: [],
    presentedEvidenceIds: [],
    confessed: false,
    memoryHighlights: [],
  };
}

function getEngineMode(): 'gemini' | 'local-simulation' {
  return process.env.GEMINI_API_KEY?.trim() ? 'gemini' : 'local-simulation';
}

function computeProgress(session: GameSession): InvestigationProgress {
  const totalSecretsCount = SUSPECT_PROFILES.reduce(
    (sum, s) => sum + s.secrets.length,
    0
  );
  const revealedSecretsCount = Object.values(session.suspectStates).reduce(
    (sum, st) => sum + st.revealedSecretIds.length,
    0
  );
  const interrogatedSuspectIds = Object.values(session.suspectStates)
    .filter((st) => st.questionCount > 0)
    .map((st) => st.suspectId);

  return {
    discoveredEvidenceCount: session.discoveredEvidenceIds.length,
    totalEvidenceCount: EVIDENCE_ITEMS.length,
    revealedSecretsCount,
    totalSecretsCount,
    interrogatedSuspectIds,
    accusationUnlocked:
      interrogatedSuspectIds.length >= 2 ||
      session.discoveredEvidenceIds.length >= 5,
  };
}

export function createSession(): GameSession {
  const sessionId = crypto.randomUUID();
  const suspectStates: Record<string, SuspectDynamicState> = {};
  const messagesBySuspect: Record<string, ChatMessage[]> = {};

  for (const profile of SUSPECT_PROFILES) {
    suspectStates[profile.id] = createInitialState(profile);
    messagesBySuspect[profile.id] = [
      {
        id: `intro_${profile.id}`,
        suspectId: profile.id,
        sender: 'system',
        text: `${profile.name} (${profile.role}) is seated in the Ravenswood parlor. Public alibi: ${profile.publicAlibi}`,
        timestamp: new Date().toISOString(),
      },
    ];
  }

  const session: GameSession = {
    sessionId,
    suspectStates,
    discoveredEvidenceIds: EVIDENCE_ITEMS.filter((e) => e.initiallyDiscovered).map(
      (e) => e.id
    ),
    messagesBySuspect,
    lastEngineUsed: getEngineMode(),
  };

  sessions.set(sessionId, session);
  return session;
}

export function getOrCreateSession(
  sessionId?: string,
  savedState?: SerializedSessionState
): GameSession {
  if (sessionId && sessions.has(sessionId)) {
    return sessions.get(sessionId)!;
  }
  if (savedState && savedState.sessionId) {
    return rehydrateSession(savedState);
  }
  return createSession();
}

export function rehydrateSession(saved: SerializedSessionState): GameSession {
  if (sessions.has(saved.sessionId)) {
    return sessions.get(saved.sessionId)!;
  }

  const suspectStates: Record<string, SuspectDynamicState> = {};
  const messagesBySuspect: Record<string, ChatMessage[]> = {};

  for (const profile of SUSPECT_PROFILES) {
    const incomingState = saved.suspectStates?.[profile.id];
    suspectStates[profile.id] = incomingState
      ? {
          ...createInitialState(profile),
          ...incomingState,
          suspectId: profile.id,
        }
      : createInitialState(profile);

    const incomingMessages = saved.messagesBySuspect?.[profile.id];
    messagesBySuspect[profile.id] =
      Array.isArray(incomingMessages) && incomingMessages.length > 0
        ? incomingMessages
        : [
            {
              id: `intro_${profile.id}`,
              suspectId: profile.id,
              sender: 'system',
              text: `${profile.name} (${profile.role}) is seated in the Ravenswood parlor. Public alibi: ${profile.publicAlibi}`,
              timestamp: new Date().toISOString(),
            },
          ];
  }

  const discoveredEvidenceIds = Array.isArray(saved.discoveredEvidenceIds)
    ? saved.discoveredEvidenceIds.filter((id) => evidenceMap.has(id))
    : EVIDENCE_ITEMS.filter((e) => e.initiallyDiscovered).map((e) => e.id);

  // Ensure initial evidence is always present
  for (const item of EVIDENCE_ITEMS) {
    if (item.initiallyDiscovered && !discoveredEvidenceIds.includes(item.id)) {
      discoveredEvidenceIds.push(item.id);
    }
  }

  const session: GameSession = {
    sessionId: saved.sessionId,
    suspectStates,
    discoveredEvidenceIds,
    messagesBySuspect,
    accusationResult: saved.accusationResult,
    lastEngineUsed: getEngineMode(),
  };

  sessions.set(saved.sessionId, session);
  return session;
}

export function getSessionSnapshot(session: GameSession): SessionSnapshot {
  const discoveredEvidence = session.discoveredEvidenceIds
    .map((id) => evidenceMap.get(id))
    .filter((e): e is EvidenceItem => Boolean(e));

  return {
    sessionId: session.sessionId,
    engineMode: getEngineMode(),
    geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash',
    caseOverview: CASE_OVERVIEW,
    suspects: SUSPECT_PROFILES.map((profile) => {
      const state = session.suspectStates[profile.id];
      const revealedSecrets = profile.secrets.filter((sec) =>
        state.revealedSecretIds.includes(sec.id)
      );
      return {
        id: profile.id,
        name: profile.name,
        age: profile.age,
        role: profile.role,
        relationshipToVictim: profile.relationshipToVictim,
        archetype: profile.archetype,
        archetypeLabel: profile.archetypeLabel,
        portraitAccent: profile.portraitAccent,
        initials: profile.initials,
        publicAlibi: profile.publicAlibi,
        voiceSignature: profile.voiceSignature,
        state,
        revealedSecrets,
      };
    }),
    discoveredEvidence,
    allEvidenceCount: EVIDENCE_ITEMS.length,
    messagesBySuspect: session.messagesBySuspect,
    progress: computeProgress(session),
    accusationResult: session.accusationResult,
  };
}

export async function processInterrogation(
  req: InterrogateRequest
): Promise<InterrogateResponse> {
  if (!sessions.has(req.sessionId) && req.savedState) {
    rehydrateSession(req.savedState);
  }
  const session = sessions.get(req.sessionId);
  if (!session) {
    throw new Error('Session not found.');
  }

  const profile = suspectMap.get(req.suspectId);
  if (!profile) {
    throw new Error('Suspect not found.');
  }

  const currentState = session.suspectStates[profile.id];
  const presentedEvidence = req.evidenceId
    ? evidenceMap.get(req.evidenceId)
    : undefined;

  if (
    req.evidenceId &&
    (!presentedEvidence || !session.discoveredEvidenceIds.includes(req.evidenceId))
  ) {
    throw new Error('Selected evidence has not been discovered yet.');
  }

  const history = session.messagesBySuspect[profile.id] ?? [];
  const progress = computeProgress(session);

  const turn = await runSuspectTurn({
    profile,
    currentState,
    history,
    detectiveMessage: req.message.trim(),
    presentedEvidence,
    allEvidenceMap: evidenceMap,
    progress,
    reopenApproach: req.reopenApproach,
  });

  session.suspectStates[profile.id] = turn.stateUpdate.nextState;
  session.lastEngineUsed = turn.engineUsed;

  for (const evId of turn.stateUpdate.newlyUnlockedEvidenceIds) {
    if (!session.discoveredEvidenceIds.includes(evId) && evidenceMap.has(evId)) {
      session.discoveredEvidenceIds.push(evId);
    }
  }

  history.push(turn.detectiveMessageRecord, turn.suspectMessageRecord);
  session.messagesBySuspect[profile.id] = history;

  const unlockedEvidence = turn.stateUpdate.newlyUnlockedEvidenceIds
    .map((id) => evidenceMap.get(id))
    .filter((e): e is EvidenceItem => Boolean(e));

  return {
    reply: turn.suspectMessageRecord,
    suspectState: turn.stateUpdate.nextState,
    revealedSecrets: turn.stateUpdate.newlyRevealedSecrets,
    unlockedEvidence,
    progress: computeProgress(session),
    engineUsed: turn.engineUsed,
  };
}

export function processAccusation(
  sessionId: string,
  accusedSuspectId: string,
  reasoning: string,
  savedState?: SerializedSessionState
): AccusationResult {
  if (!sessions.has(sessionId) && savedState) {
    rehydrateSession(savedState);
  }
  const session = sessions.get(sessionId);
  if (!session) {
    throw new Error('Session not found.');
  }

  const accused = suspectMap.get(accusedSuspectId);
  if (!accused) {
    throw new Error('Accused suspect not found.');
  }

  const trueCulprit = SUSPECT_PROFILES.find((s) => s.isGuilty)!;
  const correct = accused.id === trueCulprit.id;
  const progress = computeProgress(session);

  const claraConfessed = session.suspectStates[trueCulprit.id].confessed;
  const hasKeyProof =
    session.discoveredEvidenceIds.includes('ev_ethics_complaint') &&
    (session.discoveredEvidenceIds.includes('ev_elena_eyewitness') ||
      session.discoveredEvidenceIds.includes('ev_conservatory_vial'));

  let score = 0;
  if (correct) {
    score += 55;
    score += Math.round(
      (progress.discoveredEvidenceCount / progress.totalEvidenceCount) * 25
    );
    score += Math.round(
      (progress.revealedSecretsCount / progress.totalSecretsCount) * 15
    );
    if (claraConfessed) score += 5;
  } else {
    score += Math.round(
      (progress.discoveredEvidenceCount / progress.totalEvidenceCount) * 25
    );
  }
  score = Math.min(100, score);

  const grade: AccusationResult['grade'] =
    score >= 90 ? 'S' : score >= 75 ? 'A' : score >= 55 ? 'B' : 'C';

  const missedClues = EVIDENCE_ITEMS.filter(
    (e) => !session.discoveredEvidenceIds.includes(e.id)
  ).map((e) => e.title);

  const narrativeOutcome = correct
    ? claraConfessed
      ? `Case Closed with Total Precision. You saw past Dr. Clara Thorne's calm bedside poise, uncovered her falsified trial motive, dismantled her 10:40 PM clock trick, and forced a full confession. Your reasoning ("${reasoning.slice(0, 120)}") held airtight.`
      : hasKeyProof
        ? `Right Arrest. You identified Dr. Clara Thorne as the killer based on the aconite toxicology, the ethics complaint, and east-wing placement—even while she fought to stay composed until the handcuffs clicked.`
        : `Lucky Arrest, Thin Case. You named Dr. Clara Thorne, the true killer, though key corroborating evidence was still missing from your dossier.`
    : `Wrongful Accusation. ${accused.name} was hiding personal secrets—not murder. While you closed in on the wrong suspect, Dr. Clara Thorne calmly disposed of the remaining aconite vial and slipped away before the 8:00 AM ethics audit could expose her.`;

  const result: AccusationResult = {
    correct,
    accusedSuspectId: accused.id,
    trueCulpritId: trueCulprit.id,
    score,
    grade,
    verdictTitle: correct
      ? 'Culprit Unmasked: Dr. Clara Thorne'
      : `Mistaken Arrest: ${accused.name} Was Innocent`,
    narrativeOutcome,
    missedClues,
  };

  session.accusationResult = result;
  return result;
}

export function inspectSuspectPrompt(
  sessionId: string,
  suspectId: string,
  savedState?: SerializedSessionState
): { systemPrompt: string; state: SuspectDynamicState } {
  if (!sessions.has(sessionId) && savedState) {
    rehydrateSession(savedState);
  }
  const session = sessions.get(sessionId);
  if (!session) throw new Error('Session not found.');
  const profile = suspectMap.get(suspectId);
  if (!profile) throw new Error('Suspect not found.');

  const state = session.suspectStates[profile.id];
  const dummyAnalysis = analyzeDetectiveInput('Tell me what happened tonight.', false);
  const noopUpdate = updateSuspectState(profile, state, dummyAnalysis);

  const prompt = buildSuspectSystemPrompt({
    profile,
    state,
    stateUpdate: {
      ...noopUpdate,
      nextState: state,
      newlyRevealedSecrets: [],
      newlyUnlockedEvidenceIds: [],
      justConfessed: false,
      justEndedConversation: false,
      reopenedConversation: false,
    },
    analysis: dummyAnalysis,
    allEvidenceMap: evidenceMap,
    progress: computeProgress(session),
  });

  return { systemPrompt: prompt, state };
}
