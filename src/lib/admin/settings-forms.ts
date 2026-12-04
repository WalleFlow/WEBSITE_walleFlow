import { privateSettingsSchema, siteSettingsSchema } from '@/content/schema/settings';

/** Configuración edits everything public except measurement (Medición has its own module). */
export const generalSettingsSchema = siteSettingsSchema.omit({ tracking: true, verification: true });
export const trackingSettingsSchema = siteSettingsSchema.pick({ tracking: true, verification: true });

export const settingsFormSchema = generalSettingsSchema.extend({ private: privateSettingsSchema });
