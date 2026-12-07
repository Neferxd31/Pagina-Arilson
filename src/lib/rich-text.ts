// Formato sencillo para los textos largos que edita el admin (envíos, términos, privacidad):
//   ## Título        → subtítulo
//   - punto          → lista
//   **texto**        → negrita
//   [texto](/link)   → enlace (solo https://, mailto: o rutas de la tienda)
//   línea en blanco  → nuevo párrafo
//   {whatsapp}       → variables que se reemplazan por los datos de la tienda

const SAFE_LINK = /^(?:https:\/\/|mailto:|\/(?!\/))[^\s"'<>]*$/;

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function renderInline(text: string, vars: Record<string, string>): string {
  return escapeHtml(text)
    .replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? escapeHtml(vars[name]) : match))
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (match, label: string, url: string) => {
      const href = url.replace(/&amp;/g, '&');
      return SAFE_LINK.test(href) ? `<a href="${escapeHtml(href)}">${label}</a>` : match;
    });
}

export function renderRichText(source: string, vars: Record<string, string> = {}): string {
  const html: string[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];

  const flush = () => {
    if (paragraph.length > 0) html.push(`<p>${paragraph.join(' ')}</p>`);
    if (list.length > 0) html.push(`<ul>${list.map((item) => `<li>${item}</li>`).join('')}</ul>`);
    paragraph = [];
    list = [];
  };

  for (const rawLine of source.replace(/\r\n?/g, '\n').split('\n')) {
    const line = rawLine.trim();
    if (!line) {
      flush();
      continue;
    }
    const heading = /^(#{2,3})\s+(.*)$/.exec(line);
    if (heading) {
      flush();
      const level = heading[1].length;
      html.push(`<h${level}>${renderInline(heading[2], vars)}</h${level}>`);
      continue;
    }
    const bullet = /^[-*]\s+(.*)$/.exec(line);
    if (bullet) {
      if (paragraph.length > 0) flush();
      list.push(renderInline(bullet[1], vars));
      continue;
    }
    if (list.length > 0) flush();
    paragraph.push(renderInline(line, vars));
  }
  flush();
  return html.join('\n');
}
