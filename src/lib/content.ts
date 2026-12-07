import { STORE } from '../config';

// Textos de la página que el admin edita desde /admin/contenido. Cada sección se guarda en una fila de site_settings.
// Los valores por defecto son los textos que tenía la página, así nada cambia hasta que el admin edite algo.

export type SectionKey = 'store' | 'home' | 'about' | 'legal' | 'promotions';

type FieldKind = 'text' | 'textarea' | 'richtext' | 'url' | 'phone' | 'email' | 'toggle' | 'date' | 'image';

export interface FieldDef {
  key: string;
  label: string;
  kind: FieldKind;
  max?: number;
  required?: boolean;
  hint?: string;
  placeholder?: string;
}

export interface ListDef {
  key: string;
  label: string;
  kind: 'list';
  itemLabel: string;
  max: number;
  fields: FieldDef[];
  hint?: string;
}

export interface SectionDef {
  key: SectionKey;
  title: string;
  description: string;
  fields: (FieldDef | ListDef)[];
}

type Value = string | boolean | Record<string, string | boolean>[];
export type SectionValues = Record<string, Value>;

const DEFAULT_MAX: Record<FieldKind, number> = {
  text: 160,
  textarea: 1000,
  richtext: 20_000,
  url: 300,
  phone: 15,
  email: 120,
  toggle: 0,
  date: 10,
  image: 60,
};

export const SECTIONS: SectionDef[] = [
  {
    key: 'store',
    title: 'Datos de la tienda',
    description: 'Se usan en toda la página: pie de página, contacto, páginas legales y el WhatsApp al que llegan los pedidos.',
    fields: [
      { key: 'whatsappNumber', label: 'Número de WhatsApp', kind: 'phone', required: true, hint: 'Con el indicativo del país, sin espacios ni +. Aquí llegan los pedidos.', placeholder: '573001234567' },
      { key: 'email', label: 'Correo de contacto', kind: 'email', hint: 'Aparece en la política de privacidad.' },
      { key: 'instagramUrl', label: 'Link de Instagram', kind: 'url' },
      { key: 'instagramHandle', label: 'Usuario de Instagram', kind: 'text', max: 60 },
      { key: 'tiktokUrl', label: 'Link de TikTok', kind: 'url' },
      { key: 'tiktokHandle', label: 'Usuario de TikTok', kind: 'text', max: 60 },
      { key: 'location', label: 'Ubicación', kind: 'text', max: 80 },
      { key: 'locationDetail', label: 'Detalle de la ubicación', kind: 'text', max: 80 },
      { key: 'schedule', label: 'Horario de atención', kind: 'text', max: 80, hint: 'Si lo dejas vacío no se muestra.', placeholder: 'Lunes a sábado, 8 a. m. a 7 p. m.' },
      { key: 'scheduleDetail', label: 'Detalle del horario', kind: 'text', max: 80, placeholder: 'Domingos y festivos solo por WhatsApp' },
      { key: 'footerText', label: 'Texto del pie de página', kind: 'textarea', max: 200 },
      { key: 'seoDescription', label: 'Descripción para Google y al compartir', kind: 'textarea', max: 200, hint: 'Lo que aparece debajo del nombre de la tienda en Google y WhatsApp.' },
    ],
  },
  {
    key: 'home',
    title: 'Portada',
    description: 'La primera página que ve el cliente.',
    fields: [
      { key: 'heroEyebrow', label: 'Texto pequeño sobre el título', kind: 'text', max: 80 },
      { key: 'heroTitle', label: 'Título principal', kind: 'text', max: 100, required: true },
      { key: 'heroHighlight', label: 'Palabra resaltada al final del título', kind: 'text', max: 40 },
      { key: 'heroLead', label: 'Texto bajo el título', kind: 'textarea', max: 300 },
      { key: 'primaryLabel', label: 'Botón principal: texto', kind: 'text', max: 40 },
      { key: 'primaryLink', label: 'Botón principal: link', kind: 'url', hint: 'Una página de la tienda (/productos) o un link https://' },
      { key: 'secondaryLabel', label: 'Botón secundario: texto', kind: 'text', max: 40 },
      { key: 'secondaryLink', label: 'Botón secundario: link', kind: 'url' },
      {
        key: 'highlights',
        label: 'Puntos bajo los botones',
        kind: 'list',
        itemLabel: 'Punto',
        max: 4,
        fields: [{ key: 'text', label: 'Texto', kind: 'text', max: 60, required: true }],
      },
      { key: 'featuredTitle', label: 'Título de "Destacados"', kind: 'text', max: 80 },
      { key: 'showCategories', label: 'Mostrar categorías', kind: 'toggle' },
      { key: 'showNew', label: 'Mostrar "Nuevos"', kind: 'toggle' },
      { key: 'newTitle', label: 'Título de "Nuevos"', kind: 'text', max: 80 },
      { key: 'showSale', label: 'Mostrar "Ofertas"', kind: 'toggle' },
      { key: 'saleTitle', label: 'Título de "Ofertas"', kind: 'text', max: 80 },
      { key: 'trustTitle', label: 'Título del bloque "Por qué EsencialesCol"', kind: 'text', max: 120 },
      {
        key: 'promises',
        label: 'Pasos del bloque "Por qué EsencialesCol"',
        kind: 'list',
        itemLabel: 'Paso',
        max: 4,
        fields: [
          { key: 'title', label: 'Título', kind: 'text', max: 40, required: true },
          { key: 'text', label: 'Texto', kind: 'text', max: 120 },
        ],
      },
    ],
  },
  {
    key: 'about',
    title: 'Nosotros y testimonios',
    description: 'La página "Nosotros".',
    fields: [
      { key: 'heroTitle', label: 'Título', kind: 'text', max: 100, required: true },
      { key: 'heroLead', label: 'Texto bajo el título', kind: 'textarea', max: 400 },
      { key: 'clientsCount', label: 'Número de clientes', kind: 'text', max: 10 },
      { key: 'clientsLabel', label: 'Texto bajo el número', kind: 'text', max: 40 },
      { key: 'storyTitle', label: 'Título de la historia', kind: 'text', max: 100 },
      { key: 'storyText', label: 'Historia', kind: 'textarea', max: 2000, hint: 'Deja una línea en blanco para empezar otro párrafo.' },
      { key: 'quote', label: 'Frase destacada', kind: 'text', max: 160 },
      { key: 'quoteAuthor', label: 'Autor de la frase', kind: 'text', max: 80 },
      { key: 'testimonialsTitle', label: 'Título de testimonios', kind: 'text', max: 100 },
      {
        key: 'testimonials',
        label: 'Testimonios',
        kind: 'list',
        itemLabel: 'Testimonio',
        max: 9,
        hint: 'Si no hay ninguno, la sección no se muestra.',
        fields: [
          { key: 'name', label: 'Nombre', kind: 'text', max: 60, required: true },
          { key: 'detail', label: 'Detalle', kind: 'text', max: 60, placeholder: 'Cliente · Cúcuta' },
          { key: 'text', label: 'Lo que dijo', kind: 'textarea', max: 400, required: true },
        ],
      },
      { key: 'ctaTitle', label: 'Título del llamado final', kind: 'text', max: 100 },
    ],
  },
  {
    key: 'legal',
    title: 'Envíos y páginas legales',
    description:
      'Formato: "## Título", "- punto de lista", "**negrita**", "[texto](/envios)", línea en blanco para nuevo párrafo. {whatsapp} y {correo} se reemplazan por los datos de la tienda. Mientras quede algún "[Pendiente" la página muestra el aviso de borrador.',
    fields: [
      { key: 'shipping', label: 'Envíos y garantías', kind: 'richtext' },
      { key: 'terms', label: 'Términos y condiciones', kind: 'richtext' },
      { key: 'privacy', label: 'Política de privacidad', kind: 'richtext' },
    ],
  },
  {
    key: 'promotions',
    title: 'Promociones',
    description: 'Barra de anuncio en todas las páginas y banners en la portada. Con fechas se activan y se apagan solos.',
    fields: [
      { key: 'announcementEnabled', label: 'Mostrar barra de anuncio', kind: 'toggle' },
      { key: 'announcementText', label: 'Texto del anuncio', kind: 'text', max: 140, placeholder: 'Envío gratis en Cúcuta por compras desde $100.000' },
      { key: 'announcementLink', label: 'Link del anuncio (opcional)', kind: 'url' },
      { key: 'announcementStart', label: 'Desde', kind: 'date', hint: 'Vacío: desde ya.' },
      { key: 'announcementEnd', label: 'Hasta', kind: 'date', hint: 'Vacío: sin fecha de fin.' },
      {
        key: 'banners',
        label: 'Banners de la portada',
        kind: 'list',
        itemLabel: 'Banner',
        max: 6,
        hint: 'Aparecen debajo del título principal. Para un combo, crea el producto combo y pon su link aquí.',
        fields: [
          { key: 'enabled', label: 'Activo', kind: 'toggle' },
          { key: 'title', label: 'Título', kind: 'text', max: 80, required: true },
          { key: 'text', label: 'Texto', kind: 'textarea', max: 200 },
          { key: 'imageKey', label: 'Imagen (opcional)', kind: 'image' },
          { key: 'buttonLabel', label: 'Texto del botón', kind: 'text', max: 40, placeholder: 'Ver promoción' },
          { key: 'link', label: 'Link del botón', kind: 'url', placeholder: '/p/combo-gamer' },
          { key: 'startDate', label: 'Desde', kind: 'date' },
          { key: 'endDate', label: 'Hasta', kind: 'date' },
        ],
      },
    ],
  },
];

const SHIPPING = `## Envíos
- Cúcuta y área metropolitana: entrega a domicilio. [Pendiente: costo y tiempo de entrega].
- Resto de Colombia: envío por transportadora. [Pendiente: transportadoras, costo y tiempo estimado].
- El costo y la fecha de entrega se confirman por WhatsApp antes de cerrar la compra.

## Derecho de retracto
Como la compra se hace a distancia, tienes 5 días hábiles desde que recibes el producto para retractarte, siempre que el producto esté sin uso y en su empaque original (Ley 1480 de 2011, artículo 47). [Pendiente: quién asume el costo del envío de devolución].

## Garantía
Todos los productos tienen garantía legal por defectos de fabricación. El tiempo de garantía de cada producto aparece en su página. [Pendiente: tiempo mínimo general de garantía].

## Cómo hacer un reclamo
Escríbenos al WhatsApp {whatsapp} con tu número de pedido (empieza por EC-), una foto o video del problema y la fecha de compra. Te respondemos en máximo 15 días hábiles.`;

const TERMS = `## 1. Quiénes somos
EsencialesCol es una tienda de tecnología útil con sede en Cúcuta, Colombia, administrada por Arilson Gilberto Contreras Hernández. [Pendiente: cédula o NIT].

## 2. Cómo comprar
- Eliges los productos, colores y cantidades y los agregas al carrito.
- Al pulsar "Pedir por WhatsApp" se registra tu pedido y se abre un chat con el detalle.
- La compra se confirma en ese chat, donde acordamos el envío y el pago. Un pedido sin confirmar no aparta el producto.

## 3. Precios y disponibilidad
Los precios están en pesos colombianos (COP) e incluyen [Pendiente: confirmar si incluyen IVA]. El costo del envío no está incluido y se informa por WhatsApp antes de confirmar. Los precios y el stock pueden cambiar sin previo aviso; siempre se respeta el precio que te confirmemos en el chat.

## 4. Pagos
[Pendiente: medios de pago aceptados].

## 5. Envíos, cambios y garantías
Se explican en la página [Envíos y garantías](/envios).

## 6. Ley aplicable
Estas condiciones se rigen por las leyes de Colombia, en especial el Estatuto del Consumidor (Ley 1480 de 2011). Para cualquier duda escríbenos al WhatsApp {whatsapp}.`;

const PRIVACY = `## 1. Responsable del tratamiento
- Nombre: Arilson Gilberto Contreras Hernández (EsencialesCol).
- Identificación: [Pendiente: cédula o NIT].
- Domicilio: Cúcuta, Norte de Santander, Colombia. [Pendiente: dirección completa].
- Contacto: WhatsApp {whatsapp} · Correo: {correo}.

## 2. Qué datos recolectamos
Cuando haces un pedido en la tienda guardamos solo lo necesario para gestionarlo:
- Nombre, ciudad, dirección y barrio, y las notas que escribas.
- Los productos, colores, cantidades y el total del pedido.
- La fecha y hora en que autorizaste el tratamiento de tus datos.

No recibimos datos de pago en la página: el pago se acuerda por WhatsApp. Por seguridad, para evitar pedidos falsos, guardamos durante una hora una huella cifrada de la conexión desde la que se hizo el pedido; nunca la dirección IP real.

## 3. Para qué usamos tus datos
- Preparar, enviar y hacer seguimiento a tu pedido.
- Contactarte por WhatsApp sobre ese pedido, su entrega y su garantía.
- [Pendiente: otras finalidades, por ejemplo promociones, solo si Arilson las va a usar].

## 4. Tus derechos
Como titular de tus datos puedes, en cualquier momento:
- Conocer, actualizar y rectificar tus datos.
- Pedir prueba de la autorización que nos diste.
- Saber qué uso le hemos dado a tus datos.
- Revocar la autorización o pedir que borremos tus datos, cuando no exista un deber legal de conservarlos.
- Presentar quejas ante la Superintendencia de Industria y Comercio.

## 5. Cómo ejercer tus derechos
Escríbenos por WhatsApp al {whatsapp} o al correo {correo}. Respondemos consultas en máximo 10 días hábiles y reclamos en máximo 15 días hábiles.

## 6. Vigencia
Esta política rige desde [Pendiente: fecha de publicación].`;

export const DEFAULT_CONTENT = {
  store: {
    whatsappNumber: STORE.whatsappNumber,
    email: '',
    instagramUrl: STORE.instagramUrl,
    instagramHandle: '@esencialescolom',
    tiktokUrl: STORE.tiktokUrl,
    tiktokHandle: '@esencialescolomarilson',
    location: 'Cúcuta, Norte de Santander',
    locationDetail: 'Envíos a toda Colombia',
    schedule: '',
    scheduleDetail: '',
    footerText: 'Tecnología útil, accesible y cercana. Desde Cúcuta para toda Colombia.',
    seoDescription: STORE.description,
  },
  home: {
    heroEyebrow: STORE.tagline,
    heroTitle: 'Comprar bien también puede sentirse',
    heroHighlight: 'fácil.',
    heroLead: 'Seleccionamos lo que sí resuelve, te explicamos cómo usarlo y te acompañamos después de comprar.',
    primaryLabel: 'Ver productos',
    primaryLink: '/productos',
    secondaryLabel: 'Hablemos',
    secondaryLink: '/contacto',
    highlights: [{ text: 'Envíos a toda Colombia' }, { text: 'Garantía y respaldo real' }, { text: 'Atención por WhatsApp' }],
    featuredTitle: 'Los favoritos de nuestros clientes',
    showCategories: true,
    showNew: true,
    newTitle: 'Acaba de llegar',
    showSale: true,
    saleTitle: 'Precios especiales',
    trustTitle: 'Comprar tecnología no debería sentirse como una apuesta.',
    promises: [
      { title: 'Seleccionamos', text: 'Solo productos útiles, probados y con criterio.' },
      { title: 'Explicamos', text: 'Claro y sencillo: cómo se usa y para qué sirve.' },
      { title: 'Acompañamos', text: 'Después de comprar seguimos contigo.' },
    ],
  },
  about: {
    heroTitle: 'Ayudamos a comprar con confianza',
    heroLead:
      'EsencialesCol nace en Cúcuta para que comprar tecnología no se sienta como una apuesta. Más que vender productos, reducimos la fricción en cada decisión.',
    clientsCount: '35',
    clientsLabel: 'clientes fidelizados',
    storyTitle: 'Encontramos una oportunidad en la desconfianza',
    storyText:
      'EsencialesCol es un proyecto creado por el empresario Arilson Contreras. Nace del análisis de un mercado donde hay mucha oferta pero poca información confiable: se vende por vender, solo porque es tendencia, y si el producto sale malo no siempre hay garantía.\n\nNosotros elegimos otro camino: seleccionar lo que sí resuelve, explicarlo claro y acompañarte después de la compra. Convertir la incertidumbre en confianza.',
    quote: 'La oportunidad: convertir incertidumbre en confianza.',
    quoteAuthor: 'Arilson Contreras · Creador de EsencialesCol',
    testimonialsTitle: 'Lo que dicen quienes ya compraron',
    // Textos de relleno: el admin los reemplaza por testimonios reales
    testimonials: [
      {
        name: 'Lorem Ipsum',
        detail: 'Cliente · Cúcuta',
        text: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
      },
      {
        name: 'Dolor Sit',
        detail: 'Comerciante · Villa del Rosario',
        text: 'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
      },
      {
        name: 'Amet Consectetur',
        detail: 'Cliente · Bogotá',
        text: 'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.',
      },
    ],
    ctaTitle: '¿Listo para comprar con confianza?',
  },
  legal: {
    shipping: SHIPPING,
    terms: TERMS,
    privacy: PRIVACY,
  },
  promotions: {
    announcementEnabled: false,
    announcementText: '',
    announcementLink: '',
    announcementStart: '',
    announcementEnd: '',
    banners: [] as { enabled: boolean; title: string; text: string; imageKey: string; buttonLabel: string; link: string; startDate: string; endDate: string }[],
  },
};

export type SiteContent = typeof DEFAULT_CONTENT;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const IMAGE_KEY_PATTERN = /^p\/[a-f0-9-]{36}\.jpg$/;
// Links: páginas de la tienda ("/productos") o sitios seguros ("https://..."); nunca javascript: ni similares
const LINK_PATTERN = /^(?:https:\/\/[^\s"'<>]+|\/(?!\/)[^\s"'<>]*)$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function sectionDef(key: string): SectionDef | undefined {
  return SECTIONS.find((section) => section.key === key);
}

function readField(field: FieldDef, raw: unknown, label: string, errors: string[]): string | boolean {
  if (field.kind === 'toggle') return raw === true;

  const text = typeof raw === 'string' ? raw.trim() : '';
  const max = field.max ?? DEFAULT_MAX[field.kind];
  if (field.required && !text) errors.push(`Falta: ${label}.`);
  if (text.length > max) errors.push(`${label}: máximo ${max} caracteres.`);
  if (!text) return '';

  if (field.kind === 'url' && !LINK_PATTERN.test(text)) errors.push(`${label}: usa una página de la tienda (/productos) o un link que empiece por https://`);
  if (field.kind === 'phone' && !/^\d{10,15}$/.test(text)) errors.push(`${label}: escribe solo números, con el indicativo del país (ej. 573001234567).`);
  if (field.kind === 'email' && !EMAIL_PATTERN.test(text)) errors.push(`${label}: el correo no es válido.`);
  if (field.kind === 'date' && (!DATE_PATTERN.test(text) || Number.isNaN(Date.parse(text)))) errors.push(`${label}: la fecha no es válida.`);
  if (field.kind === 'image' && !IMAGE_KEY_PATTERN.test(text)) errors.push(`${label}: vuelve a subir la imagen.`);
  return text;
}

// Valida lo que envía el admin. Solo se guardan los campos conocidos, con su tipo y largo máximo
export function validateSection(key: string, body: unknown): { ok: true; value: SectionValues } | { ok: false; errors: string[] } {
  const section = sectionDef(key);
  if (!section) return { ok: false, errors: ['Sección desconocida.'] };

  const source = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
  const errors: string[] = [];
  const value: SectionValues = {};

  for (const field of section.fields) {
    if (field.kind !== 'list') {
      value[field.key] = readField(field, source[field.key], field.label, errors);
      continue;
    }
    const rawItems = Array.isArray(source[field.key]) ? (source[field.key] as unknown[]) : [];
    if (rawItems.length > field.max) errors.push(`${field.label}: máximo ${field.max}.`);
    value[field.key] = rawItems.slice(0, field.max).map((rawItem, index) => {
      const itemSource = typeof rawItem === 'object' && rawItem !== null ? (rawItem as Record<string, unknown>) : {};
      const item: Record<string, string | boolean> = {};
      for (const itemField of field.fields) {
        item[itemField.key] = readField(itemField, itemSource[itemField.key], `${field.itemLabel} ${index + 1}, ${itemField.label.toLowerCase()}`, errors);
      }
      return item;
    });
  }

  if (errors.length > 0) return { ok: false, errors: [...new Set(errors)] };
  return { ok: true, value };
}

// Lo guardado se mezcla con los valores por defecto: un campo nuevo o dañado nunca deja la página sin texto
export function mergeContent(rows: { key: string; value: unknown }[]): SiteContent {
  const content = structuredClone(DEFAULT_CONTENT) as unknown as Record<SectionKey, SectionValues>;
  for (const row of rows) {
    const section = sectionDef(row.key);
    if (!section || typeof row.value !== 'object' || row.value === null) continue;
    const stored = row.value as Record<string, unknown>;
    for (const field of section.fields) {
      const value = stored[field.key];
      const expected = field.kind === 'list' ? 'list' : field.kind === 'toggle' ? 'boolean' : 'string';
      const actual = Array.isArray(value) ? 'list' : typeof value;
      if (actual === expected) content[section.key][field.key] = value as Value;
    }
  }
  return content as unknown as SiteContent;
}

// "573223381876" → "+57 322 338 1876"
export function formatWhatsapp(number: string): string {
  const colombian = /^57(\d{3})(\d{3})(\d{4})$/.exec(number);
  return colombian ? `+57 ${colombian[1]} ${colombian[2]} ${colombian[3]}` : `+${number}`;
}

export function isWithinDates(start: string, end: string, today: string): boolean {
  return (!start || start <= today) && (!end || today <= end);
}

// Textos largos con {whatsapp} y {correo}
export function legalVars(store: SiteContent['store']): Record<string, string> {
  return { whatsapp: formatWhatsapp(store.whatsappNumber), correo: store.email || '[Pendiente]' };
}

export function contentImageKeys(content: SiteContent): string[] {
  return content.promotions.banners.map((banner) => banner.imageKey).filter(Boolean);
}
