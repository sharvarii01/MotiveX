import type {
  EvidenceItem,
  SuspectDynamicState,
  SuspectMood,
  SuspectProfile,
  SuspectSecret,
} from '../../shared/types.js';
import type { AnalyzedDetectiveInput } from './toneAnalyzer.js';

export interface StateUpdateResult {
  nextState: SuspectDynamicState;
  newlyRevealedSecrets: SuspectSecret[];
  newlyUnlockedEvidenceIds: string[];
  justConfessed: boolean;
  justEndedConversation: boolean;
  reopenedConversation: boolean;
}

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function deriveMood(
  profile: SuspectProfile,
  state: SuspectDynamicState
): SuspectMood {
  if (state.confessed) return 'confessing';
  if (state.conversationEnded) return 'withdrawn';

  switch (profile.archetype) {
    case 'NERVOUS':
      if (state.stress >= 72) return 'cornered';
      return state.stress >= 42 ? 'anxious' : 'guarded';
    case 'ARROGANT':
      if (state.stress >= 70 && state.defensiveness >= 75) return 'cornered';
      return state.defensiveness >= 55 ? 'irritated' : 'calm';
    case 'EMOTIONAL':
      if (state.stress >= 78) return 'cornered';
      if (state.defensiveness >= 68) return 'irritated';
      return 'grieving';
    case 'MANIPULATIVE':
      if (state.stress >= 75) return 'cornered';
      return state.defensiveness >= 58 ? 'guarded' : 'calm';
    case 'INNOCENT_SECRETIVE':
      if (state.trust >= 66) return 'calm';
      if (state.stress >= 72) return 'cornered';
      return state.defensiveness >= 60 ? 'guarded' : 'anxious';
    case 'INTELLIGENT_MURDERER':
      if (state.confessed) return 'confessing';
      if (state.stress >= 72) return 'cornered';
      if (state.defensiveness >= 60) return 'guarded';
      return 'calm';
  }
}

function isEvidenceRelevantToSuspect(
  evidence: EvidenceItem | undefined,
  suspectId: string
): boolean {
  if (!evidence) return false;
  return evidence.implicatesSuspectIds.includes(suspectId);
}

/**
 * Computes deterministic emotional, relational, secret-reveal, and walk-out
 * state transitions before the AI prompt or local simulator runs.
 */
export function updateSuspectState(
  profile: SuspectProfile,
  currentState: SuspectDynamicState,
  analysis: AnalyzedDetectiveInput,
  presentedEvidence?: EvidenceItem,
  reopenApproach?: 'calm' | 'confront'
): StateUpdateResult {
  const next: SuspectDynamicState = {
    ...currentState,
    revealedSecretIds: [...currentState.revealedSecretIds],
    presentedEvidenceIds: [...currentState.presentedEvidenceIds],
    memoryHighlights: [...currentState.memoryHighlights],
  };

  let reopenedConversation = false;
  if (next.conversationEnded) {
    if (reopenApproach === 'calm' || analysis.tone === 'polite' || analysis.tone === 'empathetic') {
      next.conversationEnded = false;
      next.endedReason = undefined;
      next.trust = clamp(next.trust + 10);
      next.stress = clamp(next.stress - 12);
      next.defensiveness = clamp(next.defensiveness - 10);
      reopenedConversation = true;
    } else if (reopenApproach === 'confront' || presentedEvidence) {
      next.conversationEnded = false;
      next.endedReason = undefined;
      next.stress = clamp(next.stress + 8);
      next.defensiveness = clamp(next.defensiveness + 6);
      reopenedConversation = true;
    }
  }

  next.questionCount += 1;

  // Update tone streaks
  if (analysis.tone === 'suspicious' || analysis.tone === 'confrontational') {
    next.suspiciousStreak += 1;
    next.politeStreak = 0;
  } else if (analysis.tone === 'polite' || analysis.tone === 'empathetic') {
    next.politeStreak += 1;
    next.suspiciousStreak = 0;
  } else {
    next.suspiciousStreak = Math.max(0, next.suspiciousStreak - 1);
  }

  // Record presented evidence
  const isNewEvidence =
    presentedEvidence && !next.presentedEvidenceIds.includes(presentedEvidence.id);
  if (presentedEvidence && isNewEvidence) {
    next.presentedEvidenceIds.push(presentedEvidence.id);
  }

  const evidenceHitsSuspect = isEvidenceRelevantToSuspect(
    presentedEvidence,
    profile.id
  );

  // Archetype-tuned delta calculation
  let trustDelta = 0;
  let stressDelta = 0;
  let defensivenessDelta = 0;
  let composureDelta = 0;

  if (analysis.tone === 'empathetic') {
    trustDelta += profile.archetype === 'ARROGANT' ? 3 : 11;
    stressDelta -= 6;
    defensivenessDelta -= 8;
    composureDelta += 4;
  } else if (analysis.tone === 'polite') {
    trustDelta += 7;
    stressDelta -= 4;
    defensivenessDelta -= 5;
    composureDelta += 2;
  } else if (analysis.tone === 'suspicious') {
    trustDelta -= 6;
    stressDelta += profile.archetype === 'INTELLIGENT_MURDERER' ? 3 : 9;
    defensivenessDelta += 9;
    composureDelta -= profile.archetype === 'INTELLIGENT_MURDERER' ? 2 : 7;
  } else if (analysis.tone === 'confrontational') {
    trustDelta -= 12;
    stressDelta += profile.archetype === 'INTELLIGENT_MURDERER' ? 5 : 15;
    defensivenessDelta += 14;
    composureDelta -= profile.archetype === 'INTELLIGENT_MURDERER' ? 4 : 12;
  } else {
    // Neutral inquiry
    trustDelta += 2;
    stressDelta += 1;
  }

  // Repeated suspicious questioning escalates irritation / panic
  if (next.suspiciousStreak >= 2) {
    defensivenessDelta += 6;
    stressDelta += profile.archetype === 'INTELLIGENT_MURDERER' ? 2 : 6;
    trustDelta -= 4;
  }

  // Evidence impact
  if (presentedEvidence) {
    if (evidenceHitsSuspect) {
      if (profile.archetype === 'INTELLIGENT_MURDERER') {
        // Murderer stays cool on single weak clues, reacts more strongly to accumulating proof
        const strongHits = next.presentedEvidenceIds.filter((id) =>
          ['ev_toxicology_report', 'ev_conservatory_vial', 'ev_ethics_complaint', 'ev_elena_eyewitness'].includes(id)
        ).length;
        stressDelta += strongHits >= 2 ? 22 : 11;
        defensivenessDelta += strongHits >= 2 ? 18 : 9;
        composureDelta -= strongHits >= 2 ? 18 : 7;
      } else {
        stressDelta += 16;
        defensivenessDelta += 10;
        composureDelta -= 12;
      }
    } else {
      // Evidence does not implicate this suspect directly
      if (profile.archetype === 'ARROGANT') {
        defensivenessDelta += 4;
      } else if (profile.archetype === 'MANIPULATIVE' || profile.archetype === 'INTELLIGENT_MURDERER') {
        composureDelta += 2;
      }
    }
  }

  // Emotional suspect gets rattled discussing the victim or relationship
  if (
    profile.archetype === 'EMOTIONAL' &&
    (analysis.topics.includes('victim') || analysis.topics.includes('relationship'))
  ) {
    stressDelta += 8;
    composureDelta -= 8;
  }

  // Nervous suspect gets anxious when asked about finances, conservatory, or alibi
  if (
    profile.archetype === 'NERVOUS' &&
    (analysis.topics.includes('finances') ||
      analysis.topics.includes('conservatory') ||
      analysis.topics.includes('alibi'))
  ) {
    stressDelta += 9;
    composureDelta -= 7;
  }

  // Innocent secretive suspect opens up notably when treated gently on consecutive turns
  if (
    profile.archetype === 'INNOCENT_SECRETIVE' &&
    next.politeStreak >= 2 &&
    next.presentedEvidenceIds.includes('ev_muddy_slippers')
  ) {
    trustDelta += 10;
    defensivenessDelta -= 8;
  }

  next.trust = clamp(next.trust + trustDelta);
  next.stress = clamp(next.stress + stressDelta);
  next.defensiveness = clamp(next.defensiveness + defensivenessDelta);
  next.composure = clamp(next.composure + composureDelta);

  // Evaluate secret unlocks
  const newlyRevealedSecrets: SuspectSecret[] = [];
  const newlyUnlockedEvidenceIds: string[] = [];

  for (const secret of profile.secrets) {
    if (next.revealedSecretIds.includes(secret.id)) continue;

    let unlocked = false;

    // Special handling for the Intelligent Murderer's full confession:
    // Requires undeniable proof (toxicology + ethics complaint + eyewitness OR conservatory vial)
    if (secret.id === 'sec_clara_confession') {
      const hasTox = next.presentedEvidenceIds.includes('ev_toxicology_report');
      const hasEthics = next.presentedEvidenceIds.includes('ev_ethics_complaint');
      const hasPlacement =
        next.presentedEvidenceIds.includes('ev_elena_eyewitness') ||
        next.presentedEvidenceIds.includes('ev_conservatory_vial');
      const presentedCount = [hasTox, hasEthics, hasPlacement].filter(Boolean).length;

      if (hasTox && hasEthics && hasPlacement) {
        unlocked = true;
      } else if (
        presentedCount >= 2 &&
        presentedEvidence &&
        ['ev_toxicology_report', 'ev_ethics_complaint', 'ev_elena_eyewitness', 'ev_conservatory_vial'].includes(
          presentedEvidence.id
        ) &&
        next.stress >= 78
      ) {
        // High accumulated pressure with 2 critical pillars + active confrontation can break her if Elena's eyewitness is one of them
        if (next.presentedEvidenceIds.includes('ev_elena_eyewitness')) {
          unlocked = true;
        }
      }
    } else if (secret.triggerType === 'trust') {
      if (secret.minTrust !== undefined && next.trust >= secret.minTrust) {
        unlocked = true;
      }
    } else if (secret.triggerType === 'pressure') {
      if (secret.minStress !== undefined && next.stress >= secret.minStress) {
        unlocked = true;
      }
    } else if (secret.triggerType === 'evidence') {
      const reqs = secret.requiredEvidenceIds ?? [];
      if (reqs.some((id) => next.presentedEvidenceIds.includes(id))) {
        unlocked = true;
      }
    } else if (secret.triggerType === 'either_trust_or_evidence') {
      const reqs = secret.requiredEvidenceIds ?? [];
      const trustMet = secret.minTrust !== undefined && next.trust >= secret.minTrust;
      const stressMet = secret.minStress !== undefined && next.stress >= secret.minStress;
      const evidenceMet = reqs.some((id) => next.presentedEvidenceIds.includes(id));

      // Topic relevance ensures Toby's conservatory sighting surfaces when discussing the east wing/timeline/alibi or under trust/stress
      if (secret.id === 'sec_toby_saw_clara') {
        const relevantTopic =
          analysis.topics.includes('conservatory') ||
          analysis.topics.includes('timeline') ||
          analysis.topics.includes('alibi') ||
          analysis.topics.includes('other_suspect') ||
          analysis.mentionedSuspectIds.includes('clara');
        if (
          next.questionCount >= 2 &&
          (trustMet || stressMet) &&
          (relevantTopic || next.questionCount >= 3)
        ) {
          unlocked = true;
        }
      } else if (secret.id === 'sec_toby_sketches') {
        const relevantTopic =
          analysis.topics.includes('finances') ||
          analysis.topics.includes('secret') ||
          analysis.topics.includes('conservatory') ||
          analysis.topics.includes('alibi');
        if (evidenceMet || ((trustMet || stressMet) && relevantTopic)) {
          unlocked = true;
        }
      } else if (secret.id === 'sec_marcus_ethics_memo') {
        const relevantTopic =
          analysis.topics.includes('other_suspect') ||
          analysis.topics.includes('victim') ||
          analysis.topics.includes('secret') ||
          analysis.mentionedSuspectIds.includes('clara');
        if (
          (trustMet && relevantTopic) ||
          (stressMet && next.presentedEvidenceIds.includes('ev_escrow_waiver'))
        ) {
          unlocked = true;
        }
      } else if (trustMet || stressMet || evidenceMet) {
        unlocked = true;
      }
    }

    if (unlocked) {
      next.revealedSecretIds.push(secret.id);
      newlyRevealedSecrets.push(secret);
      if (secret.unlocksEvidenceId) {
        newlyUnlockedEvidenceIds.push(secret.unlocksEvidenceId);
      }
      if (secret.id === 'sec_clara_confession') {
        next.confessed = true;
        next.composure = 28;
        next.stress = 88;
      }
    }
  }

  // Check if suspect attempts to end conversation (walk-out / refusal)
  let justEndedConversation = false;
  if (
    !reopenedConversation &&
    !next.confessed &&
    next.questionCount >= 2 &&
    !next.conversationEnded
  ) {
    if (
      profile.archetype === 'ARROGANT' &&
      next.suspiciousStreak >= 3 &&
      analysis.tone === 'confrontational'
    ) {
      next.conversationEnded = true;
      next.endedReason =
        'Victor snapped his cuffs and refused to indulge further baseless accusations.';
      justEndedConversation = true;
    } else if (
      profile.archetype === 'INNOCENT_SECRETIVE' &&
      next.trust <= 18 &&
      analysis.tone === 'confrontational'
    ) {
      next.conversationEnded = true;
      next.endedReason =
        'Elena shut down emotionally after harsh badgering and turned toward the door.';
      justEndedConversation = true;
    } else if (
      profile.archetype === 'EMOTIONAL' &&
      newlyRevealedSecrets.some((s) => s.id === 'sec_nadia_trust_cut') &&
      analysis.tone === 'confrontational'
    ) {
      next.conversationEnded = true;
      next.endedReason =
        'Nadia broke down sobbing over her family betrayal and tried to end the interview.';
      justEndedConversation = true;
    } else if (
      profile.archetype === 'MANIPULATIVE' &&
      newlyRevealedSecrets.some((s) => s.id === 'sec_marcus_escrow') &&
      analysis.tone === 'confrontational'
    ) {
      next.conversationEnded = true;
      next.endedReason =
        'Marcus invoked his right to terminate questioning until formally subpoenaed.';
      justEndedConversation = true;
    }
  }

  next.mood = deriveMood(profile, next);

  const justConfessed =
    !currentState.confessed && next.confessed;

  return {
    nextState: next,
    newlyRevealedSecrets,
    newlyUnlockedEvidenceIds,
    justConfessed,
    justEndedConversation,
    reopenedConversation,
  };
}
