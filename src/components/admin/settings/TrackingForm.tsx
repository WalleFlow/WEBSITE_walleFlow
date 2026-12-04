'use client';

import { saveTracking } from '@/app/admin/(protected)/medicion/actions';
import { Alert } from '@/components/ui/Alert';
import { adminMessages } from '@/lib/admin/messages';
import { trackingSettingsSchema } from '@/lib/admin/settings-forms';
import { SchemaCardForm } from './SchemaCardForm';

const { tracking } = adminMessages;

export function TrackingForm({ initial }: { initial: Record<string, unknown> }) {
  return (
    <div className="flex flex-col gap-5">
      <Alert tone="info">{tracking.gtmRule}</Alert>
      <SchemaCardForm
        schema={trackingSettingsSchema}
        initial={initial}
        idPrefix="tracking"
        onSave={saveTracking}
        savedText={tracking.saved}
        invalidText={tracking.invalid}
        hints={tracking.hints}
        cards={[
          { keys: ['tracking'], title: tracking.integrationsCard },
          { keys: ['verification'], title: tracking.verificationCard },
        ]}
      />
    </div>
  );
}
