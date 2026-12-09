import { SmsService } from './sms.service';
import type { IntegrationSettingsService } from '../integration-settings/integration-settings.service';

/** Builds the service over a fake settings resolver keyed by registry keys (e.g. `sms.apiKey`). */
function makeService(values: Record<string, string> = {}): SmsService {
  const settings = {
    resolve: async (key: string) => values[key],
  } as unknown as IntegrationSettingsService;
  return new SmsService(settings);
}

describe('SmsService.normalizePhone', () => {
  const sms = makeService();

  it('expands a local Zambian number to country-code format', () => {
    expect(sms.normalizePhone('0977123456')).toBe('260977123456');
  });

  it('strips a leading + and separators', () => {
    expect(sms.normalizePhone('+260 97 712 3456')).toBe('260977123456');
    expect(sms.normalizePhone('(0977)-123-456')).toBe('260977123456');
  });

  it('passes through an already-international number', () => {
    expect(sms.normalizePhone('260961234567')).toBe('260961234567');
  });

  it('rejects empty, non-numeric, or too-short input', () => {
    expect(sms.normalizePhone('')).toBeNull();
    expect(sms.normalizePhone(null)).toBeNull();
    expect(sms.normalizePhone('not-a-number')).toBeNull();
    expect(sms.normalizePhone('12345')).toBeNull();
  });
});

describe('SmsService send (no provider configured)', () => {
  it('does not deliver and reports not-configured when no API key is set', async () => {
    const sms = makeService();
    expect(await sms.isEnabled()).toBe(false);
    const result = await sms.send('0977123456', 'hello');
    expect(result.ok).toBe(false);
    expect(result.message).toMatch(/not configured/i);
  });

  it('returns a no-recipients result when every number is invalid', async () => {
    const sms = makeService({ 'sms.apiKey': 'test-key' });
    const result = await sms.send(['bad', '123'], 'hello');
    expect(result.ok).toBe(false);
    expect(result.sent).toBe(0);
  });
});
