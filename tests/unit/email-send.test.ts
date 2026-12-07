import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const { describeSendError } = await import('@/lib/email/send');

describe('describeSendError', () => {
  it('keeps the status, code and message of a provider error', () => {
    expect(
      describeSendError({
        statusCode: 403,
        name: 'validation_error',
        message: 'The walleflow.com domain is not verified.',
      }),
    ).toEqual({
      statusCode: 403,
      name: 'validation_error',
      message: 'The walleflow.com domain is not verified.',
    });
  });

  it('masks email addresses quoted in the message', () => {
    const described = describeSendError({
      statusCode: 403,
      name: 'validation_error',
      message: 'You can only send testing emails to your own email address (owner@example.com).',
    });
    expect(described.message).not.toContain('owner@example.com');
    expect(described.message).toContain('[address]');
  });

  it('handles thrown values that are not provider errors', () => {
    expect(describeSendError(new TypeError('fetch failed'))).toMatchObject({
      name: 'TypeError',
      message: 'fetch failed',
    });
    expect(describeSendError('boom')).toEqual({ statusCode: null, name: null, message: 'boom' });
  });

  it('caps long messages', () => {
    expect(describeSendError({ message: 'x'.repeat(1000) }).message).toHaveLength(300);
  });
});
