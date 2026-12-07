import { describe, expect, it } from 'vitest';
import { renderRichText } from '../src/lib/rich-text';

describe('renderRichText', () => {
  it('renders headings, lists, paragraphs and bold text', () => {
    const html = renderRichText('## Envíos\n- Cúcuta\n- Colombia\n\nTexto **importante**\nsigue aquí.');
    expect(html).toBe('<h2>Envíos</h2>\n<ul><li>Cúcuta</li><li>Colombia</li></ul>\n<p>Texto <strong>importante</strong> sigue aquí.</p>');
  });

  it('replaces the store variables', () => {
    expect(renderRichText('Escríbenos al {whatsapp}. {otra}', { whatsapp: '+57 300' })).toBe('<p>Escríbenos al +57 300. {otra}</p>');
  });

  it('never lets HTML or unsafe links through', () => {
    const html = renderRichText('<script>alert(1)</script> [clic](javascript:alert(1)) [ok](/envios) [web](https://a.co/x?a=1&b=2)');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('href="javascript');
    expect(html).toContain('<a href="/envios">ok</a>');
    expect(html).toContain('<a href="https://a.co/x?a=1&amp;b=2">web</a>');
  });
});
