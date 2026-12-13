import { useState } from 'react';
import { Award, Film, Gavel, Languages, Volume2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { AccusationResult, SessionSnapshot } from '../../shared/types.js';

interface AccuseModalProps {
  suspects: SessionSnapshot['suspects'];
  existingResult?: AccusationResult;
  onClose: () => void;
  onSubmitAccusation: (suspectId: string, reasoning: string) => Promise<void>;
  onResetGame: () => Promise<void>;
}

export function AccusationModal({
  suspects,
  existingResult,
  onClose,
  onSubmitAccusation,
  onResetGame,
}: AccuseModalProps) {
  const [chosenId, setChosenId] = useState(suspects[0]?.id ?? '');
  const [reasoning, setReasoning] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async () => {
    if (!chosenId || submitting) return;
    setSubmitting(true);
    try {
      await onSubmitAccusation(chosenId, reasoning);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Gavel className="h-4 w-4 text-gray-900" />
            {existingResult ? 'Official Case Verdict' : 'Make Final Accusation'}
          </DialogTitle>
          <DialogDescription>
            {existingResult
              ? 'Review the outcome and any unrecovered clues from your investigation.'
              : 'Only one guest murdered Julian Mercer. Nervous, emotional, or secretive people may simply be hiding unrelated personal truths.'}
          </DialogDescription>
        </DialogHeader>

        {existingResult ? (
          <div className="space-y-4">
            <Alert variant={existingResult.correct ? 'success' : 'destructive'}>
              <Award className="h-4 w-4" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <AlertTitle className="mb-0 text-sm">
                  {existingResult.verdictTitle}
                </AlertTitle>
                <Badge
                  variant={existingResult.correct ? 'success' : 'destructive'}
                >
                  Grade {existingResult.grade} ({existingResult.score}/100)
                </Badge>
              </div>
              <AlertDescription className="mt-2">
                {existingResult.narrativeOutcome}
              </AlertDescription>
            </Alert>

            {existingResult.missedClues.length > 0 && (
              <Card>
                <CardHeader className="p-3.5 pb-2">
                  <CardTitle className="text-xs uppercase tracking-wider text-slate-500">
                    Unrecovered Clues ({existingResult.missedClues.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-3.5 pt-0">
                  <ul className="list-disc space-y-1 pl-4 text-xs text-slate-600">
                    {existingResult.missedClues.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={onClose}>
                Keep Reviewing Logs
              </Button>
              <Button onClick={() => void onResetGame()}>
                Play New Case Session
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="accuse-select">Who is the murderer?</Label>
              <Select value={chosenId} onValueChange={setChosenId}>
                <SelectTrigger id="accuse-select">
                  <SelectValue placeholder="Select a suspect" />
                </SelectTrigger>
                <SelectContent>
                  {suspects.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name} — {s.role}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="accuse-reason">
                Detective’s Case Theory (Motive, Method & Key Evidence)
              </Label>
              <Textarea
                id="accuse-reason"
                className="min-h-[100px]"
                placeholder="Explain why the suspect killed Julian Mercer and how they faked the timeline..."
                value={reasoning}
                onChange={(e) => setReasoning(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                disabled={submitting}
                onClick={() => void handleConfirm()}
              >
                <Gavel className="h-4 w-4" />
                {submitting ? 'Submitting Warrant...' : 'Issue Arrest Warrant'}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

interface PromptModalProps {
  suspectName: string;
  systemPrompt: string;
  onClose: () => void;
}

export function PromptInspectorModal({
  suspectName,
  systemPrompt,
  onClose,
}: PromptModalProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Live AI System Prompt — {suspectName}</DialogTitle>
          <DialogDescription>
            This dynamic prompt updates after every turn with emotional state,
            detective rapport, strict knowledge boundaries, revealed vs. hidden
            secrets, memory highlights, and presented evidence.
          </DialogDescription>
        </DialogHeader>
        <pre className="max-h-[58vh] overflow-y-auto whitespace-pre-wrap rounded-md border border-gray-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-gray-800">
          {systemPrompt}
        </pre>
      </DialogContent>
    </Dialog>
  );
}

const DEMO_CONTENT = {
  en: {
    title: 'How MotiveX Works — Live Interrogation Walkthrough',
    description:
      'Watch and listen to how detective tone, dynamic emotional telemetry, evidence presentation, and hidden secrets interact across six AI suspect personalities.',
    videoSrc: '/demo/motivex-demo-en.webm',
    vttSrc: '/demo/motivex-en.vtt',
    vttLabel: 'English',
    audioHint: 'English voiceover enabled (use player controls to adjust volume or captions).',
    cards: [
      {
        title: '1. Tone Shapes Behaviour',
        body: 'Your phrasing (polite, empathetic, suspicious, or confrontational) dynamically shifts each suspect’s Trust, Stress, and Composure.',
      },
      {
        title: '2. Pressure vs. Empathy',
        body: 'Pressing Toby triggers accidental slip-ups, whereas Elena shuts down under hostility and only reveals eyewitness proof when trusted.',
      },
      {
        title: '3. Intelligent Murderer Concealment',
        body: 'Dr. Clara Thorne stays calm through ordinary questioning and only breaks when confronted with undeniable corroborating evidence.',
      },
      {
        title: '4. Live AI Prompt & Memory',
        body: 'Every turn rebuilds an individualized system prompt enforcing knowledge boundaries, memory highlights, and revealed secrets.',
      },
    ],
  },
  hi: {
    title: 'MotiveX कैसे काम करता है — लाइव पूछताछ डेमो',
    description:
      'देखें और सुनें कि जासूस का लहज़ा, भावनात्मक मीटर, सबूत और छिपे हुए राज़ छह अलग-अलग AI संदिग्धों के व्यवहार को कैसे बदलते हैं।',
    videoSrc: '/demo/motivex-demo-hi.webm',
    vttSrc: '/demo/motivex-hi.vtt',
    vttLabel: 'हिन्दी',
    audioHint: 'हिन्दी वॉइसओवर चालू है (वॉल्यूम और कैप्शन के लिए वीडियो कंट्रोल का उपयोग करें)।',
    cards: [
      {
        title: '1. लहज़े से बदलता व्यवहार',
        body: 'आपके सवाल पूछने का तरीका (विनम्र, सहानुभूतिपूर्ण, संदिग्ध या सख्त) हर किरदार का Trust, Stress और Composure बदलता है।',
      },
      {
        title: '2. दबाव बनाम भरोसा',
        body: 'सख्त दबाव में टोबी गलती से राज़ उगल देता है, जबकि एलेना गुस्से में चुप हो जाती है और सिर्फ भरोसे पर गवाही देती है।',
      },
      {
        title: '3. चालाक हत्यारे की मानसिकता',
        body: 'डॉक्टर क्लारा थॉर्न सामान्य सवालों में शांत रहती हैं और केवल पक्के सबूतों के सामने आने पर ही जुर्म कबूल करती हैं।',
      },
      {
        title: '4. लाइव AI प्रॉम्प्ट और मेमोरी',
        body: 'हर सवाल के बाद किरदार की मेमोरी, जानकारी की सीमा और खुल चुके राज़ के अनुसार सिस्टम प्रॉम्प्ट अपडेट होता है।',
      },
    ],
  },
} as const;

export function DemoVideoModal({ onClose }: { onClose: () => void }) {
  const [lang, setLang] = useState<'en' | 'hi'>(() => {
    const saved = localStorage.getItem('motivex_demo_lang');
    return saved === 'hi' ? 'hi' : 'en';
  });

  const handleLangChange = (next: string) => {
    const chosen = next === 'hi' ? 'hi' : 'en';
    setLang(chosen);
    localStorage.setItem('motivex_demo_lang', chosen);
  };

  const content = DEMO_CONTENT[lang];

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-3 pr-8">
            <DialogTitle className="flex items-center gap-2">
              <Film className="h-4 w-4 text-gray-900" />
              {content.title}
            </DialogTitle>

            <div className="flex items-center gap-2">
              <Label
                htmlFor="demo-lang-select"
                className="inline-flex items-center gap-1 text-xs text-slate-500"
              >
                <Languages className="h-3.5 w-3.5" />
                Audio Language:
              </Label>
              <Select value={lang} onValueChange={handleLangChange}>
                <SelectTrigger id="demo-lang-select" className="h-8 w-40 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="hi">हिन्दी (Hindi)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogDescription>{content.description}</DialogDescription>
        </DialogHeader>

        <div className="overflow-hidden rounded-lg border border-gray-200 bg-slate-50">
          <video
            key={lang}
            src={content.videoSrc}
            controls
            autoPlay
            playsInline
            className="block max-h-[50vh] w-full bg-slate-950"
          >
            <track
              kind="captions"
              src={content.vttSrc}
              srcLang={lang}
              label={content.vttLabel}
              default
            />
          </video>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Volume2 className="h-3.5 w-3.5 text-slate-600 shrink-0" />
          <span>{content.audioHint}</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {content.cards.map((card) => (
            <Card key={card.title}>
              <CardHeader className="p-3.5 pb-1">
                <CardTitle className="text-xs">{card.title}</CardTitle>
              </CardHeader>
              <CardContent className="p-3.5 pt-0 text-xs text-slate-600">
                {card.body}
              </CardContent>
            </Card>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
