import { z } from 'zod';
import { allowedImageMimes, MAX_UPLOAD_BYTES } from './image';

export const mediaPathSchema = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp|avif)$/);

const alt = z.string().trim().min(1).max(300);

export const uploadSlotSchema = z.object({
  mime: z.enum(allowedImageMimes),
  size: z.number().int().min(1).max(MAX_UPLOAD_BYTES),
});
export const finalizeUploadSchema = z.object({ path: mediaPathSchema, altEn: alt, altEs: alt });
export const mediaAltSchema = z.object({ id: z.uuid(), altEn: alt, altEs: alt });
export const mediaIdSchema = z.object({ id: z.uuid() });
