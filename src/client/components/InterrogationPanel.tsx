import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Cpu,
  FileSearch,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { getMoodBadgeVariant } from '@/lib/moodBadge';
import type {
  ChatMessage,
  EvidenceItem,
  SessionSnapshot,
} from '../../shared/types.js';

interface Props {
  suspect: SessionSnapshot['suspects'][number];
  messages: ChatMessage[];
  discoveredEvidence: EvidenceItem[];
  selectedEvidenceId: string;
  onSelectEvidence: (id: string) => void;
  onSendMessage: (
    message: string,
    evidenceId?: string,
    reopenApproach?: 'calm' | 'confront'
  ) => Promise<void>;
  onInspectPrompt: () => void;
  isSending: boolean;
}

const QUICK_STARTERS = [
  {
    label: 'Polite alibi check',
    text: 'Thank you for speaking with me. Could you calmly walk me through where you were between 10:15 PM and 11:10 PM?',
  },
  {
    label: 'Empathetic check-in',
    text: 'I know tonight has been painful, and I appreciate your honesty. How were things really between you and Julian before dinner?',
  },
  {
    label: 'Suspicious pressure',
    text: 'Your timeline feels convenient and parts of it don’t add up. What are you hiding from me about tonight?',
  },
  {
    label: 'Ask about other guests',
    text: 'Who else in this house seemed unusually tense, deceptive, or out of place around 10:30 to 11:00 PM?',
  },
];

export function InterrogationPanel({
  suspect,
  messages,
  discoveredEvidence,
  selectedEvidenceId,
  onSelectEvidence,
  onSendMessage,
  onInspectPrompt,
  isSending,
}: Props) {
  const [draft, setDraft] = useState('');
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, suspect.id]);

  const evidenceLookup = new Map(discoveredEvidence.map((e) => [e.id, e]));

  const handleSubmit = async (reopenApproach?: 'calm' | 'confront') => {
    const trimmed = draft.trim();
    const fallbackText =
      reopenApproach === 'calm'
        ? 'Wait—please sit back down. I’m not here to bully you, I just need to understand your side calmly.'
        : reopenApproach === 'confront'
          ? 'You don’t get to walk out of a murder inquiry. Sit down and answer my questions.'
          : '';
    const finalMessage = trimmed || fallbackText;
    if (!finalMessage || isSending) return;

    setDraft('');
    await onSendMessage(
      finalMessage,
      selectedEvidenceId || undefined,
      reopenApproach
    );
  };

  const meters = [
    {
      label: 'Composure',
      val: suspect.state.composure,
      barColor: 'bg-sky-600',
    },
    {
      label: 'Trust',
      val: suspect.state.trust,
      barColor: 'bg-emerald-600',
    },
    {
      label: 'Defensiveness',
      val: suspect.state.defensiveness,
      barColor: 'bg-amber-500',
    },
    {
      label: 'Stress',
      val: suspect.state.stress,
      barColor: 'bg-red-600',
    },
  ];

  return (
    <section className="flex h-full min-h-0 flex-col bg-slate-50/70">
      {/* Suspect Header & Psychological Telemetry */}
      <div className="border-b border-gray-200 bg-white px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-gray-900">
                {suspect.name}
              </h2>
              <Badge variant="outline">{suspect.archetypeLabel}</Badge>
              <Badge
                variant={getMoodBadgeVariant(suspect.state.mood)}
                className="capitalize"
              >
                Mood: {suspect.state.mood}
              </Badge>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              <span className="font-medium text-gray-900">Public Alibi: </span>
              {suspect.publicAlibi}
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={onInspectPrompt}
            title="Inspect live AI system prompt & memory state"
          >
            <Cpu className="h-3.5 w-3.5" />
            AI Prompt
          </Button>
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {meters.map((m) => (
            <div
              key={m.label}
              className="rounded-md border border-gray-200 bg-slate-50/70 px-3 py-2"
            >
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="font-medium text-slate-500">{m.label}</span>
                <span className="font-mono font-semibold text-gray-900">
                  {m.val}%
                </span>
              </div>
              <Progress value={m.val} indicatorClassName={m.barColor} />
            </div>
          ))}
        </div>
      </div>

      {/* Transcript Feed */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {messages.map((msg) => {
          if (msg.sender === 'system') {
            return (
              <div
                key={msg.id}
                className="mx-auto max-w-2xl rounded-md border border-gray-200 bg-white px-4 py-2.5 text-center text-xs leading-relaxed text-slate-600 shadow-xs"
              >
                {msg.text}
              </div>
            );
          }

          const isDetective = msg.sender === 'detective';
          const attachedEv = msg.presentedEvidenceId
            ? evidenceLookup.get(msg.presentedEvidenceId)
            : undefined;

          return (
            <div
              key={msg.id}
              className={`flex ${isDetective ? 'justify-end' : 'justify-start'}`}
            >
              <Card
                className={`max-w-[85%] sm:max-w-[78%] ${
                  isDetective
                    ? 'border-gray-900 bg-gray-900 text-white'
                    : 'border-gray-200 bg-white text-gray-900'
                }`}
              >
                <CardContent className="p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span
                      className={`font-semibold ${
                        isDetective ? 'text-slate-200' : 'text-gray-900'
                      }`}
                    >
                      {isDetective ? 'Detective (You)' : suspect.name}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {msg.toneDetected && (
                        <Badge
                          variant="outline"
                          className={
                            isDetective
                              ? 'border-slate-700 bg-slate-800 text-slate-200 font-mono text-[10px] uppercase'
                              : 'font-mono text-[10px] uppercase'
                          }
                        >
                          Tone: {msg.toneDetected}
                        </Badge>
                      )}
                      {msg.moodAtResponse && (
                        <Badge
                          variant={getMoodBadgeVariant(msg.moodAtResponse)}
                          className="capitalize text-[10px]"
                        >
                          {msg.moodAtResponse}
                        </Badge>
                      )}
                    </div>
                  </div>

                  {msg.internalCue && (
                    <div className="rounded-sm border border-gray-100 bg-slate-50 px-2.5 py-1.5 text-xs italic text-slate-600">
                      [{msg.internalCue}]
                    </div>
                  )}

                  <p
                    className={`whitespace-pre-wrap text-sm leading-relaxed ${
                      isDetective ? 'text-white' : 'text-gray-800'
                    }`}
                  >
                    {msg.text}
                  </p>

                  {attachedEv && (
                    <div
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                        isDetective
                          ? 'border-slate-700 bg-slate-800 text-slate-200'
                          : 'border-gray-200 bg-slate-50 text-gray-700'
                      }`}
                    >
                      <FileSearch className="h-3 w-3" />
                      Presented Evidence: {attachedEv.title}
                    </div>
                  )}

                  {msg.newlyRevealedSecrets &&
                    msg.newlyRevealedSecrets.length > 0 && (
                      <Alert variant="success" className="p-2.5">
                        <Sparkles className="h-3.5 w-3.5" />
                        <AlertTitle>Secret Revealed</AlertTitle>
                        <AlertDescription>
                          {msg.newlyRevealedSecrets.join(', ')}
                        </AlertDescription>
                      </Alert>
                    )}

                  {msg.newlyUnlockedEvidence &&
                    msg.newlyUnlockedEvidence.length > 0 && (
                      <Alert variant="success" className="p-2.5">
                        <FileSearch className="h-3.5 w-3.5" />
                        <AlertTitle>New Evidence Added to Locker</AlertTitle>
                        <AlertDescription>
                          {msg.newlyUnlockedEvidence
                            .map((id) => evidenceLookup.get(id)?.title ?? id)
                            .join(', ')}
                        </AlertDescription>
                      </Alert>
                    )}
                </CardContent>
              </Card>
            </div>
          );
        })}

        {isSending && (
          <div className="flex justify-start">
            <Card className="w-72 border-gray-200 bg-white">
              <CardContent className="p-3.5 space-y-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-4/5" />
              </CardContent>
            </Card>
          </div>
        )}
        <div ref={feedEndRef} />
      </div>

      {/* Composer */}
      <div className="border-t border-gray-200 bg-white px-5 py-3 space-y-2.5">
        {suspect.state.conversationEnded ? (
          <Alert variant="destructive" className="flex flex-wrap items-center justify-between gap-3">
            <ShieldAlert className="h-4 w-4" />
            <div className="flex-1">
              <AlertTitle>Interview Interrupted</AlertTitle>
              <AlertDescription>
                {suspect.state.endedReason ||
                  `${suspect.name} attempted to end the conversation.`}
              </AlertDescription>
            </div>
            <div className="flex items-center gap-2 pl-6 sm:pl-0">
              <Button
                variant="outline"
                size="sm"
                disabled={isSending}
                onClick={() => void handleSubmit('calm')}
              >
                Reassure Calmly
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={isSending}
                onClick={() => void handleSubmit('confront')}
              >
                Press Authority
              </Button>
            </div>
          </Alert>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {QUICK_STARTERS.map((q) => (
                <Button
                  key={q.label}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 rounded-full px-2.5 text-[11px] font-normal text-slate-600"
                  onClick={() => setDraft(q.text)}
                >
                  {q.label}
                </Button>
              ))}
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-7 px-2 text-xs">
                  Templates <ChevronDown className="h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {QUICK_STARTERS.map((q) => (
                  <DropdownMenuItem
                    key={q.label}
                    onClick={() => setDraft(q.text)}
                  >
                    {q.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <FileSearch className="h-3.5 w-3.5 text-slate-500" />
            Present Evidence:
          </span>
          <div className="w-full sm:w-72">
            <Select
              value={selectedEvidenceId || 'none'}
              onValueChange={(val) =>
                onSelectEvidence(val === 'none' ? '' : val)
              }
            >
              <SelectTrigger id="ev-select" className="h-8 text-xs">
                <SelectValue placeholder="None (verbal question only)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None (verbal question only)</SelectItem>
                {discoveredEvidence.map((ev) => (
                  <SelectItem key={ev.id} value={ev.id}>
                    {ev.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-stretch gap-2">
          <Textarea
            className="min-h-[46px] max-h-[110px] resize-none text-sm"
            placeholder={`Ask ${suspect.name} a question... (Your tone—polite, empathetic, suspicious, or confrontational—shapes their reaction)`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSubmit();
              }
            }}
          />
          <Button
            className="h-auto px-4"
            disabled={!draft.trim() || isSending}
            onClick={() => void handleSubmit()}
          >
            <Send className="h-4 w-4" />
            Ask
          </Button>
        </div>
      </div>
    </section>
  );
}
