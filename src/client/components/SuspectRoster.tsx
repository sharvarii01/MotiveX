import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  MessageSquare,
  Search,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { getMoodBadgeVariant } from '@/lib/moodBadge';
import { cn } from '@/lib/utils';
import type { SessionSnapshot } from '../../shared/types.js';

interface Props {
  suspects: SessionSnapshot['suspects'];
  selectedSuspectId: string;
  onSelect: (id: string) => void;
}

export function SuspectRoster({ suspects, selectedSuspectId, onSelect }: Props) {
  const [query, setQuery] = useState('');

  const filtered = suspects.filter((s) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.role.toLowerCase().includes(q) ||
      s.archetypeLabel.toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="border-b border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Suspect Roster
          </h2>
          <Badge variant="secondary">{suspects.length} Profiles</Badge>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter suspects..."
            className="h-8 pl-8 text-xs"
            aria-label="Filter suspects"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
        {filtered.length === 0 ? (
          <div className="rounded-md border border-dashed border-gray-200 p-4 text-center text-xs text-slate-500">
            No suspects match "{query}".
          </div>
        ) : (
          filtered.map((suspect) => {
            const isActive = suspect.id === selectedSuspectId;
            return (
              <button
                key={suspect.id}
                type="button"
                onClick={() => onSelect(suspect.id)}
                className={cn(
                  'w-full rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900/15',
                  isActive
                    ? 'border-gray-300 bg-slate-50 shadow-xs'
                    : 'border-gray-200 bg-white hover:bg-slate-50/70'
                )}
              >
                <div className="flex items-center gap-2.5">
                  <Avatar className="h-9 w-9">
                    <AvatarFallback
                      className={cn(
                        'text-xs font-semibold',
                        isActive
                          ? 'bg-gray-900 text-white'
                          : 'bg-slate-100 text-gray-800'
                      )}
                    >
                      {suspect.initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-gray-900">
                      {suspect.name}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {suspect.role}
                    </p>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5">
                  <Badge variant="outline" className="text-[11px] font-medium">
                    {suspect.archetypeLabel}
                  </Badge>
                  <Badge
                    variant={getMoodBadgeVariant(suspect.state.mood)}
                    className="capitalize text-[11px]"
                  >
                    {suspect.state.mood}
                  </Badge>
                </div>

                <div className="mt-2 flex items-center justify-between border-t border-gray-100 pt-2 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="h-3 w-3" />
                    {suspect.state.questionCount} Qs
                  </span>

                  {suspect.state.confessed ? (
                    <span className="inline-flex items-center gap-1 font-medium text-red-700">
                      <CheckCircle2 className="h-3 w-3" /> Confessed
                    </span>
                  ) : suspect.state.conversationEnded ? (
                    <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                      <AlertTriangle className="h-3 w-3" /> Withdrawn
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      <Lock className="h-3 w-3" />
                      {suspect.revealedSecrets.length} secrets
                    </span>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
