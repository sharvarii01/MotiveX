import type { DetectiveTone } from '../../shared/types.js';

export type QuestionTopic =
  | 'alibi'
  | 'victim'
  | 'timeline'
  | 'finances'
  | 'secret'
  | 'other_suspect'
  | 'poison_weapon'
  | 'conservatory'
  | 'clock'
  | 'relationship'
  | 'general';

export interface AnalyzedDetectiveInput {
  tone: DetectiveTone;
  topics: QuestionTopic[];
  mentionedSuspectIds: string[];
  asksDirectAccusation: boolean;
}

const POLITE_PATTERNS = [
  /\bplease\b/i,
  /\bthank\b/i,
  /\bappreciate\b/i,
  /\btake your time\b/i,
  /\bi understand\b/i,
  /\bsorry for your loss\b/i,
  /\bmust be hard\b/i,
  /\bmust be difficult\b/i,
  /\bno rush\b/i,
  /\bhelp me understand\b/i,
  /\bi'm not accusing\b/i,
  /\bi believe you\b/i,
  /\bgently\b/i,
  /\bcalm down\b/i,
  /\breassure\b/i,
];

const EMPATHETIC_PATTERNS = [
  /\bi know this hurts\b/i,
  /\bi can see\b/i,
  /\byou must feel\b/i,
  /\bsorry\b/i,
  /\bcondolences\b/i,
  /\bprotect\b/i,
  /\btrust me\b/i,
  /\boff the record\b/i,
  /\bbetween us\b/i,
  /\bwon't judge\b/i,
  /\byour mother\b/i,
  /\byour family\b/i,
  /\bi'm on your side\b/i,
];

const SUSPICIOUS_PATTERNS = [
  /\byou're lying\b/i,
  /\byou lied\b/i,
  /\bdon't lie\b/i,
  /\bwhy did you\b/i,
  /\bexplain why\b/i,
  /\bdoesn't add up\b/i,
  /\bcontradict/i,
  /\bhiding\b/i,
  /\bconvenient\b/i,
  /\bsuspicious\b/i,
  /\badmit it\b/i,
  /\bconfess\b/i,
  /\bstop stalling\b/i,
  /\bwhy were you\b/i,
];

const CONFRONTATIONAL_PATTERNS = [
  /\byou killed\b/i,
  /\byou murdered\b/i,
  /\byou poisoned\b/i,
  /\byou're the killer\b/i,
  /\bguilty\b/i,
  /\bbullshit\b/i,
  /\bcut the act\b/i,
  /\bdrop the act\b/i,
  /\benough games\b/i,
  /\barrest\b/i,
  /\bprison\b/i,
  /!{2,}/,
];

const SUSPECT_MENTIONS: Array<{ id: string; regex: RegExp }> = [
  { id: 'toby', regex: /\b(toby|lin|archivist|assistant)\b/i },
  { id: 'victor', regex: /\b(victor|hale|dealer|gallery)\b/i },
  { id: 'nadia', regex: /\b(nadia|vance|sister)\b/i },
  { id: 'marcus', regex: /\b(marcus|sterling|attorney|lawyer|counsel)\b/i },
  { id: 'elena', regex: /\b(elena|rostova|violinist|fianc[eé]e?)\b/i },
  { id: 'clara', regex: /\b(clara|thorne|doctor|dr\.?\s*thorne|physician)\b/i },
];

export function analyzeDetectiveInput(
  message: string,
  hasEvidence: boolean
): AnalyzedDetectiveInput {
  const politeHits = POLITE_PATTERNS.filter((r) => r.test(message)).length;
  const empatheticHits = EMPATHETIC_PATTERNS.filter((r) => r.test(message)).length;
  const suspiciousHits = SUSPICIOUS_PATTERNS.filter((r) => r.test(message)).length;
  const confrontationalHits = CONFRONTATIONAL_PATTERNS.filter((r) => r.test(message)).length;

  let tone: DetectiveTone = 'neutral';
  if (confrontationalHits > 0 || (hasEvidence && suspiciousHits >= 2)) {
    tone = 'confrontational';
  } else if (suspiciousHits > 0 || (hasEvidence && politeHits === 0 && empatheticHits === 0)) {
    tone = 'suspicious';
  } else if (empatheticHits > 0) {
    tone = 'empathetic';
  } else if (politeHits > 0) {
    tone = 'polite';
  }

  const topics: QuestionTopic[] = [];
  if (/\b(alibi|where were you|10:|11:|night|upstairs|terrace|parlor|gazebo|suite)\b/i.test(message)) {
    topics.push('alibi');
  }
  if (/\b(julian|mercer|victim|dead|death|body)\b/i.test(message)) {
    topics.push('victim');
  }
  if (/\b(time|when|clock|10:40|10:55|10:50|10:35|10:25|timeline)\b/i.test(message)) {
    topics.push('timeline');
  }
  if (/\b(money|debt|escrow|trust|fund|sketch|sketches|forged|provenance|audit|gambling|bank)\b/i.test(message)) {
    topics.push('finances');
  }
  if (/\b(secret|hiding|truth|lie|lied|mud|slippers|note|letters|prague|ethics|trial|data)\b/i.test(message)) {
    topics.push('secret');
  }
  if (/\b(poison|aconite|monkshood|whiskey|decanter|vial|bottle|tea|toxicology)\b/i.test(message)) {
    topics.push('poison_weapon');
  }
  if (/\b(conservatory|greenhouse|flora|vault|study|briefcase)\b/i.test(message)) {
    topics.push('conservatory');
  }
  if (/\b(clock|pendulum|10:40)\b/i.test(message)) {
    topics.push('clock');
  }
  if (/\b(relationship|feel about|hate|love|engaged|sister|partner|argue|argument|fight)\b/i.test(message)) {
    topics.push('relationship');
  }

  const mentionedSuspectIds = SUSPECT_MENTIONS.filter((s) => s.regex.test(message)).map(
    (s) => s.id
  );
  if (mentionedSuspectIds.length > 0 || /\b(other|anyone else|who do you think|suspect)\b/i.test(message)) {
    topics.push('other_suspect');
  }

  if (topics.length === 0) {
    topics.push('general');
  }

  const asksDirectAccusation =
    /\b(did you kill|you killed|you murdered|you poisoned|you're the murderer|confess)\b/i.test(
      message
    );

  return {
    tone,
    topics,
    mentionedSuspectIds,
    asksDirectAccusation,
  };
}
