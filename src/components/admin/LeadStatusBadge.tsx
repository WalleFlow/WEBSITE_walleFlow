import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { adminMessages } from '@/lib/admin/messages';

const tones: Record<string, BadgeTone> = {
  new: 'forest',
  contacted: 'teal',
  qualified: 'teal',
  won: 'neutral',
  lost: 'muted',
  spam: 'gold',
};

export function LeadStatusBadge({ status }: { status: string }) {
  const labels: Record<string, string> = adminMessages.leads.status;
  return <Badge tone={tones[status] ?? 'neutral'}>{labels[status] ?? status}</Badge>;
}
