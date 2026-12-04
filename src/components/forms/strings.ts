import type { ReactNode } from 'react';
import type { BusinessType, LeadErrorKey, MonthlyVolume } from '@/lib/validation/lead';

/** Every string the ContactForm island needs, resolved on the server (D-030). */
export interface ContactFormStrings {
  formLabel: string;
  labels: {
    name: string;
    email: string;
    company: string;
    phone: string;
    businessType: string;
    monthlyVolume: string;
    message: string;
    consentMarketing: string;
  };
  /** Rich label with the Privacy Policy link (rendered on the server). */
  consentPrivacy: ReactNode;
  choose: string;
  honeypot: string;
  submit: string;
  pending: string;
  /** Raw template with `{firstName}` and `{email}`. */
  success: string;
  successTitle: string;
  businessTypes: { value: BusinessType; label: string }[];
  monthlyVolumes: { value: MonthlyVolume; label: string }[];
  /** Raw templates; `generic` contains `{email}`. */
  errors: Record<LeadErrorKey, string>;
  /** General contact address shown in the generic error. */
  contactEmail: string;
}
