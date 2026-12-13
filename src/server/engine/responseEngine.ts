import type {
  ChatMessage,
  EvidenceItem,
  InvestigationProgress,
  SuspectDynamicState,
  SuspectProfile,
} from '../../shared/types.js';
import { generateWithGemini } from './geminiClient.js';
import { simulateLocalSuspectResponse } from './localSimulator.js';
import { buildSuspectSystemPrompt } from './promptBuilder.js';
import { updateSuspectState, type StateUpdateResult } from './stateEngine.js';
import { analyzeDetectiveInput } from './toneAnalyzer.js';

export interface EngineTurnInput {
  profile: SuspectProfile;
  currentState: SuspectDynamicState;
  history: ChatMessage[];
  detectiveMessage: string;
  presentedEvidence?: EvidenceItem;
  allEvidenceMap: Map<string, EvidenceItem>;
  progress: InvestigationProgress;
  reopenApproach?: 'calm' | 'confront';
}

export interface EngineTurnOutput {
  detectiveMessageRecord: ChatMessage;
  suspectMessageRecord: ChatMessage;
  stateUpdate: StateUpdateResult;
  engineUsed: 'gemini' | 'local-simulation';
}

export async function runSuspectTurn(
  input: EngineTurnInput
): Promise<EngineTurnOutput> {
  const {
    profile,
    currentState,
    history,
    detectiveMessage,
    presentedEvidence,
    allEvidenceMap,
    progress,
    reopenApproach,
  } = input;

  const analysis = analyzeDetectiveInput(
    detectiveMessage,
    Boolean(presentedEvidence)
  );

  const stateUpdate = updateSuspectState(
    profile,
    currentState,
    analysis,
    presentedEvidence,
    reopenApproach
  );

  const now = new Date().toISOString();

  const detectiveMessageRecord: ChatMessage = {
    id: `msg_${Date.now()}_det`,
    suspectId: profile.id,
    sender: 'detective',
    text: detectiveMessage,
    timestamp: now,
    toneDetected: analysis.tone,
    presentedEvidenceId: presentedEvidence?.id,
  };

  // Build individual AI system prompt for this suspect + current state + memory + evidence
  const systemPrompt = buildSuspectSystemPrompt({
    profile,
    state: stateUpdate.nextState,
    stateUpdate,
    analysis,
    presentedEvidence,
    allEvidenceMap,
    progress,
  });

  const formattedUserTurn = presentedEvidence
    ? `[Presenting Evidence: "${presentedEvidence.title}" — ${presentedEvidence.summary}]\nDetective: ${detectiveMessage}`
    : detectiveMessage;

  let generated = await generateWithGemini(
    systemPrompt,
    history,
    formattedUserTurn
  );
  let engineUsed: 'gemini' | 'local-simulation' = 'gemini';

  if (!generated) {
    engineUsed = 'local-simulation';
    generated = simulateLocalSuspectResponse({
      profile,
      state: stateUpdate.nextState,
      stateUpdate,
      analysis,
      presentedEvidence,
      history,
      message: detectiveMessage,
    });
  }

  // Persist memory highlight (capped at last 10 highlights)
  if (generated.memoryNote) {
    stateUpdate.nextState.memoryHighlights = [
      ...stateUpdate.nextState.memoryHighlights,
      generated.memoryNote,
    ].slice(-10);
  }

  const suspectMessageRecord: ChatMessage = {
    id: `msg_${Date.now() + 1}_sus`,
    suspectId: profile.id,
    sender: 'suspect',
    text: generated.dialogue,
    timestamp: new Date().toISOString(),
    moodAtResponse: stateUpdate.nextState.mood,
    internalCue: generated.internalCue,
    newlyRevealedSecrets: stateUpdate.newlyRevealedSecrets.map((s) => s.title),
    newlyUnlockedEvidence: stateUpdate.newlyUnlockedEvidenceIds,
  };

  return {
    detectiveMessageRecord,
    suspectMessageRecord,
    stateUpdate,
    engineUsed,
  };
}
