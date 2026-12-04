/**
 * Whether the current request is an admin preview (Next.js Draft Mode). `draftMode()`
 * reads the bypass cookie without opting the page into dynamic rendering: during the
 * static build and for normal visitors it is `false`. Outside a request scope (scripts,
 * unit tests) it throws, which also means "no preview". `next/headers` is imported
 * lazily so this module stays importable from any environment.
 */
export async function isPreviewRequest(): Promise<boolean> {
  try {
    const { draftMode } = await import('next/headers');
    return (await draftMode()).isEnabled;
  } catch {
    return false;
  }
}
