import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzeDetectiveInput } from '../src/server/engine/toneAnalyzer.js';
import {
  EVIDENCE_ITEMS,
  SUSPECT_PROFILES,
} from '../src/server/mystery/caseData.js';
import {
  createSession,
  getSessionSnapshot,
  inspectSuspectPrompt,
  processAccusation,
  processInterrogation,
} from '../src/server/sessionStore.js';

test('defines all 6 distinct personality archetypes with exactly one guilty suspect', () => {
  const archetypes = new Set(SUSPECT_PROFILES.map((s) => s.archetype));
  assert.equal(SUSPECT_PROFILES.length, 6);
  assert.deepEqual(
    archetypes,
    new Set([
      'NERVOUS',
      'ARROGANT',
      'EMOTIONAL',
      'MANIPULATIVE',
      'INNOCENT_SECRETIVE',
      'INTELLIGENT_MURDERER',
    ])
  );

  const guilty = SUSPECT_PROFILES.filter((s) => s.isGuilty);
  assert.equal(guilty.length, 1);
  assert.equal(guilty[0].id, 'clara');
});

test('tone analyzer distinguishes polite, empathetic, suspicious, and confrontational messages', () => {
  assert.equal(
    analyzeDetectiveInput(
      'Thank you for your time, could you please walk me through your evening?',
      false
    ).tone,
    'polite'
  );
  assert.equal(
    analyzeDetectiveInput(
      'I know this hurts and I am sorry for your loss. Between us, what happened?',
      false
    ).tone,
    'empathetic'
  );
  assert.equal(
    analyzeDetectiveInput(
      'Your story does not add up and feels very suspicious. Stop stalling.',
      false
    ).tone,
    'suspicious'
  );
  assert.equal(
    analyzeDetectiveInput(
      'Cut the act! You murdered Julian and you are going to prison!!',
      true
    ).tone,
    'confrontational'
  );
});

test('Innocent but Secretive suspect opens up under empathy and withdraws under hostility', async () => {
  const session = createSession();

  // Empathetic path unlocks Elena's secret and eyewitness evidence
  await processInterrogation({
    sessionId: session.sessionId,
    suspectId: 'elena',
    message:
      'I know this must be painful, thank you for speaking with me. I am not accusing you.',
    evidenceId: 'ev_muddy_slippers',
  });
  await processInterrogation({
    sessionId: session.sessionId,
    suspectId: 'elena',
    message:
      'Please take your time, I understand you wanted to protect something personal. Between us, what happened outside?',
  });
  const thirdTurn = await processInterrogation({
    sessionId: session.sessionId,
    suspectId: 'elena',
    message:
      'I appreciate your honesty and I believe you are innocent. Please trust me—did you see anyone through the study window?',
  });

  assert.ok(thirdTurn.suspectState.trust >= 70);
  assert.ok(
    thirdTurn.suspectState.revealedSecretIds.includes('sec_elena_eyewitness')
  );
  assert.ok(
    thirdTurn.unlockedEvidence.some((e) => e.id === 'ev_elena_eyewitness')
  );

  // Hostile path causes walk-out, which can be reopened calmly
  const hostileSession = createSession();
  await processInterrogation({
    sessionId: hostileSession.sessionId,
    suspectId: 'elena',
    message: 'Stop lying! You murdered Julian and your muddy slippers prove it!!',
    evidenceId: 'ev_muddy_slippers',
  });
  const walkoutTurn = await processInterrogation({
    sessionId: hostileSession.sessionId,
    suspectId: 'elena',
    message: 'Cut the act!! Admit you killed him!!',
  });
  assert.equal(walkoutTurn.suspectState.conversationEnded, true);
  assert.equal(walkoutTurn.suspectState.mood, 'withdrawn');

  const reopened = await processInterrogation({
    sessionId: hostileSession.sessionId,
    suspectId: 'elena',
    message: 'Wait, I am sorry for pushing so hard. Please sit back down.',
    reopenApproach: 'calm',
  });
  assert.equal(reopened.suspectState.conversationEnded, false);
});

test('Nervous suspect accidentally slips up about Dr. Thorne near the conservatory', async () => {
  const session = createSession();
  const turn1 = await processInterrogation({
    sessionId: session.sessionId,
    suspectId: 'toby',
    message: 'Why were you near the east wing and conservatory around 10:25 PM?',
  });
  const turn2 = await processInterrogation({
    sessionId: session.sessionId,
    suspectId: 'toby',
    message: 'Your story sounds suspicious. Who else did you see in the conservatory corridor?',
  });
  const turn3 = await processInterrogation({
    sessionId: session.sessionId,
    suspectId: 'toby',
    message: 'Explain why you were in that hallway at 10:25 and who walked past you!',
  });

  const allUnlocked = [
    ...turn1.unlockedEvidence,
    ...turn2.unlockedEvidence,
    ...turn3.unlockedEvidence,
  ];
  assert.ok(
    turn3.suspectState.revealedSecretIds.includes('sec_toby_saw_clara')
  );
  assert.ok(allUnlocked.some((e) => e.id === 'ev_conservatory_vial'));
});

test('Intelligent Murderer stays calm initially and only confesses with undeniable evidence', async () => {
  const session = createSession();

  // Normal + single evidence interrogation: remains calm/composed, does NOT confess
  const t1 = await processInterrogation({
    sessionId: session.sessionId,
    suspectId: 'clara',
    message: 'Where were you between 10:30 PM and 11:10 PM, Doctor?',
  });
  assert.equal(t1.suspectState.confessed, false);
  assert.equal(t1.suspectState.mood, 'calm');

  const t2 = await processInterrogation({
    sessionId: session.sessionId,
    suspectId: 'clara',
    message: 'Look at this toxicology report—aconite poisoning at 10:55 PM.',
    evidenceId: 'ev_toxicology_report',
  });
  assert.equal(t2.suspectState.confessed, false);

  // Unlock ethics complaint (via Marcus) and Elena's eyewitness testimony
  await processInterrogation({
    sessionId: session.sessionId,
    suspectId: 'marcus',
    message:
      'Thank you for helping me understand the context. Who else faced serious ruin from Julian tomorrow morning?',
  });
  await processInterrogation({
    sessionId: session.sessionId,
    suspectId: 'marcus',
    message:
      'Please help me see the full picture about Dr. Clara Thorne and Julian.',
  });
  await processInterrogation({
    sessionId: session.sessionId,
    suspectId: 'marcus',
    message:
      'I appreciate your candor. What legal compliance memo did Julian ask you to prepare regarding Clara?',
  });

  // Unlock Elena's eyewitness evidence
  await processInterrogation({
    sessionId: session.sessionId,
    suspectId: 'elena',
    message: 'I understand and I am sorry for your loss. Please take your time.',
    evidenceId: 'ev_muddy_slippers',
  });
  await processInterrogation({
    sessionId: session.sessionId,
    suspectId: 'elena',
    message: 'I believe you are innocent and want to protect your privacy. Between us, what happened?',
  });
  await processInterrogation({
    sessionId: session.sessionId,
    suspectId: 'elena',
    message: 'Trust me, please—who did you see at the study window?',
  });

  // Present ethics complaint + Elena eyewitness against Clara
  await processInterrogation({
    sessionId: session.sessionId,
    suspectId: 'clara',
    message: 'Explain this draft medical ethics complaint against you.',
    evidenceId: 'ev_ethics_complaint',
  });
  const confessionTurn = await processInterrogation({
    sessionId: session.sessionId,
    suspectId: 'clara',
    message:
      'You had the motive, the aconite, and Elena saw your emerald velvet sleeve with silver cuff clasps pouring at 10:55 PM. Drop the act!',
    evidenceId: 'ev_elena_eyewitness',
  });

  assert.equal(confessionTurn.suspectState.confessed, true);
  assert.equal(confessionTurn.suspectState.mood, 'confessing');
  assert.ok(
    confessionTurn.suspectState.revealedSecretIds.includes(
      'sec_clara_confession'
    )
  );

  // Inspect live AI system prompt reflects memory, state, and knowledge boundaries
  const inspected = inspectSuspectPrompt(session.sessionId, 'clara');
  assert.match(inspected.systemPrompt, /CONFESSING/i);
  assert.match(inspected.systemPrompt, /Facts YOU DO NOT KNOW/);
  assert.match(inspected.systemPrompt, /Evidence/i);

  // Final accusation scores high
  const verdict = processAccusation(
    session.sessionId,
    'clara',
    'Poisoned Julian’s whiskey decanter with aconite at 10:52 PM and reset the clock to 10:40 PM.'
  );
  assert.equal(verdict.correct, true);
  assert.ok(verdict.score >= 80);
});

test('wrongful accusation flags innocent suspect', () => {
  const session = createSession();
  const verdict = processAccusation(
    session.sessionId,
    'toby',
    'He seemed nervous.'
  );
  assert.equal(verdict.correct, false);
  assert.equal(verdict.trueCulpritId, 'clara');
  assert.equal(EVIDENCE_ITEMS.length, 10);
});

test('stateless rehydration restores session across cold serverless instances', async () => {
  const session = createSession();
  await processInterrogation({
    sessionId: session.sessionId,
    suspectId: 'toby',
    message: 'Why were you near the east wing and conservatory around 10:25 PM?',
  });
  const snap = getSessionSnapshot(session);
  const suspectStates: Record<string, typeof snap.suspects[number]['state']> = {};
  for (const s of snap.suspects) {
    suspectStates[s.id] = s.state;
  }

  // Simulate cold instance where sessionId is only known via savedState
  const coldId = 'cold-instance-' + Date.now();
  const coldTurn = await processInterrogation({
    sessionId: coldId,
    suspectId: 'toby',
    message: 'Your story sounds suspicious. Who else did you see in the conservatory corridor?',
    savedState: {
      sessionId: coldId,
      suspectStates,
      discoveredEvidenceIds: snap.discoveredEvidence.map((e) => e.id),
      messagesBySuspect: snap.messagesBySuspect,
    },
  });
  assert.equal(coldTurn.suspectState.questionCount, 2);
});
