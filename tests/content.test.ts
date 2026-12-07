import { describe, expect, it } from 'vitest';
import { DEFAULT_CONTENT, formatWhatsapp, isWithinDates, mergeContent, validateSection } from '../src/lib/content';

describe('validateSection', () => {
  it('keeps only known fields with their types', () => {
    const result = validateSection('promotions', {
      announcementEnabled: true,
      announcementText: ' Envío gratis ',
      hacker: 'x',
      banners: [{ enabled: true, title: 'Combo gamer', link: '/p/combo-gamer', extra: 'x' }],
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.announcementText).toBe('Envío gratis');
    expect(result.value).not.toHaveProperty('hacker');
    expect(result.value.banners).toEqual([
      { enabled: true, title: 'Combo gamer', text: '', imageKey: '', buttonLabel: '', link: '/p/combo-gamer', startDate: '', endDate: '' },
    ]);
  });

  it('rejects dangerous links, bad phones and missing required fields', () => {
    const result = validateSection('store', { whatsappNumber: '+57 300', instagramUrl: 'javascript:alert(1)' });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.join(' ')).toContain('Número de WhatsApp: escribe solo números');
    expect(result.errors.join(' ')).toContain('Link de Instagram');

    const missing = validateSection('home', { heroTitle: '' });
    expect(missing.ok).toBe(false);
  });

  it('rejects unknown sections and too many items', () => {
    expect(validateSection('admin', {}).ok).toBe(false);
    const result = validateSection('home', { heroTitle: 'Hola', highlights: Array.from({ length: 5 }, () => ({ text: 'x' })) });
    expect(result.ok).toBe(false);
  });
});

describe('mergeContent', () => {
  it('falls back to the default texts for missing or broken values', () => {
    const content = mergeContent([
      { key: 'home', value: { heroTitle: 'Nuevo título', showNew: 'sí', promises: 'nada' } },
      { key: 'otra', value: { heroTitle: 'x' } },
    ]);
    expect(content.home.heroTitle).toBe('Nuevo título');
    expect(content.home.showNew).toBe(true);
    expect(content.home.promises).toEqual(DEFAULT_CONTENT.home.promises);
    expect(content.store).toEqual(DEFAULT_CONTENT.store);
  });
});

describe('helpers', () => {
  it('formats Colombian WhatsApp numbers', () => {
    expect(formatWhatsapp('573223381876')).toBe('+57 322 338 1876');
    expect(formatWhatsapp('14155550100')).toBe('+14155550100');
  });

  it('checks promotion dates (inclusive, empty means open)', () => {
    expect(isWithinDates('', '', '2026-12-06')).toBe(true);
    expect(isWithinDates('2026-12-06', '2026-12-06', '2026-12-06')).toBe(true);
    expect(isWithinDates('2026-12-07', '', '2026-12-06')).toBe(false);
    expect(isWithinDates('', '2026-12-05', '2026-12-06')).toBe(false);
  });
});
