import { useState } from 'react';
import {
  Check,
  FileSearch,
  KeyRound,
  LayoutGrid,
  Search,
  Skull,
  Table2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type {
  CaseOverview,
  EvidenceItem,
  SessionSnapshot,
} from '../../shared/types.js';

interface Props {
  caseOverview: CaseOverview;
  suspect: SessionSnapshot['suspects'][number];
  discoveredEvidence: EvidenceItem[];
  allEvidenceCount: number;
  selectedEvidenceId: string;
  onAttachEvidence: (id: string) => void;
}

export function DossierPanel({
  caseOverview,
  suspect,
  discoveredEvidence,
  allEvidenceCount,
  selectedEvidenceId,
  onAttachEvidence,
}: Props) {
  const [evidenceSearch, setEvidenceSearch] = useState('');
  const [evidenceView, setEvidenceView] = useState<'cards' | 'table'>('cards');

  const filteredEvidence = discoveredEvidence.filter((ev) => {
    const q = evidenceSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      ev.title.toLowerCase().includes(q) ||
      ev.category.toLowerCase().includes(q) ||
      ev.details.toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex h-full flex-col bg-white">
      <Tabs defaultValue="evidence" className="flex h-full flex-col">
        <div className="border-b border-gray-200 px-3 py-2.5">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="evidence">
              Evidence ({discoveredEvidence.length}/{allEvidenceCount})
            </TabsTrigger>
            <TabsTrigger value="profile">Dossier</TabsTrigger>
            <TabsTrigger value="case">Case File</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent
          value="evidence"
          className="mt-0 flex-1 overflow-y-auto p-3 space-y-3"
        >
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <Input
                value={evidenceSearch}
                onChange={(e) => setEvidenceSearch(e.target.value)}
                placeholder="Search evidence..."
                className="h-8 pl-8 text-xs"
                aria-label="Search evidence"
              />
            </div>
            <div className="inline-flex rounded-md border border-gray-200 bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={() => setEvidenceView('cards')}
                className={`rounded-sm p-1.5 text-xs ${
                  evidenceView === 'cards'
                    ? 'bg-white text-gray-900 shadow-xs'
                    : 'text-slate-500 hover:text-gray-900'
                }`}
                title="Card view"
                aria-label="Card view"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setEvidenceView('table')}
                className={`rounded-sm p-1.5 text-xs ${
                  evidenceView === 'table'
                    ? 'bg-white text-gray-900 shadow-xs'
                    : 'text-slate-500 hover:text-gray-900'
                }`}
                title="Table view"
                aria-label="Table view"
              >
                <Table2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {filteredEvidence.length === 0 ? (
            <div className="rounded-md border border-dashed border-gray-200 p-4 text-center text-xs text-slate-500">
              No evidence matches "{evidenceSearch}".
            </div>
          ) : evidenceView === 'table' ? (
            <div className="rounded-md border border-gray-200 bg-white">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Evidence</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEvidence.map((ev) => {
                    const attached = selectedEvidenceId === ev.id;
                    return (
                      <TableRow key={ev.id}>
                        <TableCell className="font-medium">
                          <div>{ev.title}</div>
                          <div className="text-[11px] font-normal text-slate-500 line-clamp-2">
                            {ev.summary}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize text-[10px]">
                            {ev.category}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant={attached ? 'default' : 'outline'}
                            className="h-7 px-2 text-[11px]"
                            onClick={() => onAttachEvidence(attached ? '' : ev.id)}
                          >
                            {attached ? 'Attached' : 'Present'}
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            filteredEvidence.map((ev) => {
              const attached = selectedEvidenceId === ev.id;
              return (
                <Card
                  key={ev.id}
                  className={attached ? 'border-gray-900 ring-1 ring-gray-900/10' : ''}
                >
                  <CardHeader className="p-3.5 pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="secondary" className="uppercase text-[10px]">
                        {ev.category}
                      </Badge>
                      {attached && (
                        <Badge variant="default" className="text-[10px]">
                          <Check className="h-3 w-3" /> Attached
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="pt-1 text-sm">{ev.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="p-3.5 pt-0 space-y-2.5">
                    <p className="text-xs leading-relaxed text-slate-600">
                      {ev.details}
                    </p>
                    <Button
                      size="sm"
                      variant={attached ? 'default' : 'outline'}
                      className="w-full"
                      onClick={() => onAttachEvidence(attached ? '' : ev.id)}
                    >
                      <FileSearch className="h-3.5 w-3.5" />
                      {attached ? 'Attached to Question' : 'Present in Interrogation'}
                    </Button>
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>

        <TabsContent
          value="profile"
          className="mt-0 flex-1 overflow-y-auto p-3 space-y-3"
        >
          <Card>
            <CardHeader className="p-3.5 pb-2">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="outline">{suspect.archetypeLabel}</Badge>
                <span className="text-xs text-slate-500">Age {suspect.age}</span>
              </div>
              <CardTitle className="pt-1 text-base">{suspect.name}</CardTitle>
              <CardDescription>{suspect.role}</CardDescription>
            </CardHeader>
            <CardContent className="p-3.5 pt-1 space-y-2 text-xs text-slate-600">
              <div>
                <span className="font-semibold text-gray-900">Relation to Victim: </span>
                {suspect.relationshipToVictim}
              </div>
              <Separator />
              <div>
                <span className="font-semibold text-gray-900">Voice & Behaviour: </span>
                {suspect.voiceSignature}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="p-3.5 pb-2">
              <CardTitle className="flex items-center gap-1.5 text-sm">
                <KeyRound className="h-4 w-4 text-slate-600" />
                Uncovered Secrets ({suspect.revealedSecrets.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3.5 pt-0">
              {suspect.revealedSecrets.length === 0 ? (
                <p className="text-xs leading-relaxed text-slate-500">
                  None uncovered yet. Adjust your questioning style—some suspects break
                  under pressure, while others open up only when they trust you.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {suspect.revealedSecrets.map((sec) => (
                    <div
                      key={sec.id}
                      className="rounded-md border border-gray-200 bg-slate-50 p-2.5"
                    >
                      <p className="text-xs font-semibold text-gray-900">
                        {sec.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {sec.summary}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="p-3.5 pb-2">
              <CardTitle className="text-sm">Suspect Memory Log</CardTitle>
              <CardDescription>
                Key claims remembered across turns
              </CardDescription>
            </CardHeader>
            <CardContent className="p-3.5 pt-0">
              {suspect.state.memoryHighlights.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No interrogation statements recorded yet.
                </p>
              ) : (
                <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-600">
                  {suspect.state.memoryHighlights.map((m, idx) => (
                    <li key={idx}>{m}</li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent
          value="case"
          className="mt-0 flex-1 overflow-y-auto p-3 space-y-3"
        >
          <Card>
            <CardHeader className="p-3.5 pb-2">
              <CardTitle className="flex items-center gap-1.5 text-sm">
                <Skull className="h-4 w-4 text-red-600" />
                Victim: {caseOverview.victim.name} ({caseOverview.victim.age})
              </CardTitle>
              <CardDescription>{caseOverview.victim.occupation}</CardDescription>
            </CardHeader>
            <CardContent className="p-3.5 pt-0">
              <Table>
                <TableBody>
                  <TableRow>
                    <TableHead className="w-28 pl-0">TOD Window</TableHead>
                    <TableCell className="pr-0 font-medium">
                      {caseOverview.victim.timeOfDeathWindow}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableHead className="pl-0">Cause</TableHead>
                    <TableCell className="pr-0 text-slate-600">
                      {caseOverview.victim.causeOfDeath}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableHead className="pl-0">Location</TableHead>
                    <TableCell className="pr-0 text-slate-600">
                      {caseOverview.victim.location}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="p-3.5 pb-2">
              <CardTitle className="text-sm">Incident Summary</CardTitle>
            </CardHeader>
            <CardContent className="p-3.5 pt-0 space-y-2 text-xs leading-relaxed text-slate-600">
              <p>{caseOverview.settingSummary}</p>
              <Separator />
              <p>{caseOverview.briefing}</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
