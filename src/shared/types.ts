export type PersonalityArchetype =
  | 'NERVOUS'
  | 'ARROGANT'
  | 'EMOTIONAL'
  | 'MANIPULATIVE'
  | 'INNOCENT_SECRETIVE'
  | 'INTELLIGENT_MURDERER';

export type SuspectMood =
  | 'calm'
  | 'anxious'
  | 'irritated'
  | 'grieving'
  | 'guarded'
  | 'cornered'
  | 'confessing'
  | 'withdrawn';

export type DetectiveTone =
  | 'polite'
  | 'empathetic'
  | 'neutral'
  | 'suspicious'
  | 'confrontational';

export interface EvidenceItem {
  id: string;
  title: string;
  category: 'forensic' | 'document' | 'physical' | 'testimony';
  summary: string;
  details: string;
  /** Which suspects are directly implicated or unsettled by this item */
  implicatesSuspectIds: string[];
  /** Whether initially available in the detective's evidence locker */
  initiallyDiscovered: boolean;
  /** Optional hint for how it's unlocked during investigation */
  unlockHint?: string;
}

export interface SuspectSecret {
  id: string;
  title: string;
  summary: string;
  isMurderRelated: boolean;
  /** Conditions that can reveal or trigger partial/full admission */
  triggerType: 'trust' | 'pressure' | 'evidence' | 'either_trust_or_evidence';
  minTrust?: number;
  minStress?: number;
  requiredEvidenceIds?: string[];
  /** Evidence unlocked in the locker once this secret surfaces */
  unlocksEvidenceId?: string;
}

export interface SuspectProfile {
  id: string;
  name: string;
  age: number;
  role: string;
  relationshipToVictim: string;
  archetype: PersonalityArchetype;
  archetypeLabel: string;
  portraitAccent: string;
  initials: string;
  isGuilty: boolean;
  publicAlibi: string;
  trueWhereabouts: string;
  /** Speech & behavioural signature for prompts and UI dossier */
  voiceSignature: string;
  /** Traits defining this specific character's human cadence */
  behaviouralTraits: string[];
  /** Strict facts this suspect personally witnessed or knows */
  knows: string[];
  /** Facts this suspect genuinely does NOT know and must never leak or invent */
  doesNotKnow: string[];
  /** Suspects they tend to deflect blame onto */
  deflectsTowardIds: string[];
  secrets: SuspectSecret[];
  initialState: {
    composure: number;
    trust: number;
    defensiveness: number;
    stress: number;
    mood: SuspectMood;
  };
}

export interface SuspectDynamicState {
  suspectId: string;
  composure: number;
  trust: number;
  defensiveness: number;
  stress: number;
  mood: SuspectMood;
  conversationEnded: boolean;
  endedReason?: string;
  questionCount: number;
  suspiciousStreak: number;
  politeStreak: number;
  revealedSecretIds: string[];
  presentedEvidenceIds: string[];
  confessed: boolean;
  /** Key takeaways the character remembers having told the detective */
  memoryHighlights: string[];
}

export interface ChatMessage {
  id: string;
  suspectId: string;
  sender: 'detective' | 'suspect' | 'system';
  text: string;
  timestamp: string;
  toneDetected?: DetectiveTone;
  presentedEvidenceId?: string;
  moodAtResponse?: SuspectMood;
  internalCue?: string;
  newlyRevealedSecrets?: string[];
  newlyUnlockedEvidence?: string[];
}

export interface CaseOverview {
  id: string;
  title: string;
  tagline: string;
  victim: {
    name: string;
    age: number;
    occupation: string;
    causeOfDeath: string;
    timeOfDeathWindow: string;
    location: string;
  };
  settingSummary: string;
  briefing: string;
}

export interface InvestigationProgress {
  discoveredEvidenceCount: number;
  totalEvidenceCount: number;
  revealedSecretsCount: number;
  totalSecretsCount: number;
  interrogatedSuspectIds: string[];
  accusationUnlocked: boolean;
}

export interface AccusationResult {
  correct: boolean;
  accusedSuspectId: string;
  trueCulpritId: string;
  score: number;
  grade: 'S' | 'A' | 'B' | 'C';
  verdictTitle: string;
  narrativeOutcome: string;
  missedClues: string[];
}

export interface SessionSnapshot {
  sessionId: string;
  engineMode: 'gemini' | 'local-simulation';
  geminiModel?: string;
  caseOverview: CaseOverview;
  suspects: Array<{
    id: string;
    name: string;
    age: number;
    role: string;
    relationshipToVictim: string;
    archetype: PersonalityArchetype;
    archetypeLabel: string;
    portraitAccent: string;
    initials: string;
    publicAlibi: string;
    voiceSignature: string;
    state: SuspectDynamicState;
    revealedSecrets: SuspectSecret[];
  }>;
  discoveredEvidence: EvidenceItem[];
  allEvidenceCount: number;
  messagesBySuspect: Record<string, ChatMessage[]>;
  progress: InvestigationProgress;
  accusationResult?: AccusationResult;
}

export interface SerializedSessionState {
  sessionId: string;
  suspectStates: Record<string, SuspectDynamicState>;
  discoveredEvidenceIds: string[];
  messagesBySuspect: Record<string, ChatMessage[]>;
  accusationResult?: AccusationResult;
}

export interface InterrogateRequest {
  sessionId: string;
  suspectId: string;
  message: string;
  evidenceId?: string;
  reopenApproach?: 'calm' | 'confront';
  savedState?: SerializedSessionState;
}

export interface InterrogateResponse {
  reply: ChatMessage;
  suspectState: SuspectDynamicState;
  revealedSecrets: SuspectSecret[];
  unlockedEvidence: EvidenceItem[];
  progress: InvestigationProgress;
  engineUsed: 'gemini' | 'local-simulation';
}
