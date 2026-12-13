import type { BadgeProps } from '@/components/ui/badge';
import type { SuspectMood } from '../../shared/types.js';

export function getMoodBadgeVariant(
  mood: SuspectMood
): BadgeProps['variant'] {
  switch (mood) {
    case 'calm':
      return 'success';
    case 'anxious':
      return 'warning';
    case 'irritated':
    case 'cornered':
    case 'confessing':
      return 'destructive';
    case 'grieving':
      return 'info';
    case 'guarded':
    case 'withdrawn':
    default:
      return 'secondary';
  }
}
