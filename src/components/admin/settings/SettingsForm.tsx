'use client';

import { saveSettings } from '@/app/admin/(protected)/configuracion/actions';
import { adminMessages } from '@/lib/admin/messages';
import { settingsFormSchema } from '@/lib/admin/settings-forms';
import { SchemaCardForm } from './SchemaCardForm';

const { settings, fields } = adminMessages;

export function SettingsForm({ initial }: { initial: Record<string, unknown> }) {
  return (
    <SchemaCardForm
      schema={settingsFormSchema}
      initial={initial}
      idPrefix="settings"
      onSave={saveSettings}
      savedText={settings.saved}
      invalidText={settings.invalid}
      cards={[
        { keys: ['siteName', 'legalName', 'address'], title: settings.publicCard, description: settings.legalNameWarning },
        { keys: ['emails', 'whatsapp', 'bookingUrl', 'responseTime'], title: fields.labels.emails, description: settings.publicCardHint },
        { keys: ['socials'], title: fields.labels.socials },
        { keys: ['features'], title: fields.labels.features },
        { keys: ['private'], title: settings.privateCard, description: settings.privateCardHint },
      ]}
    />
  );
}
