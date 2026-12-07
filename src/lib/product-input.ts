import { asSource, readInteger, readText } from './fields';
import type { PriceTier } from './pricing';

export interface VariantInput {
  id: number | null;
  colorName: string;
  colorHex: string;
  imageKey: string;
  stock: number;
}

export interface ProductInput {
  title: string;
  category: string;
  price: number;
  compareAtPrice: number | null;
  suggestedPrice: number | null;
  priceTiers: PriceTier[];
  shortDescription: string;
  howToUse: string;
  specs: string;
  warranty: string;
  videoUrl: string;
  tags: string[];
  images: string[];
  isActive: boolean;
  isFeatured: boolean;
  isNew: boolean;
  // Combo: ids de los productos que incluye; vacío = producto normal
  comboItems: number[];
  variants: VariantInput[];
}

const MAX_PRICE = 100_000_000;
const MAX_IMAGES = 10;
const MAX_VARIANTS = 20;
const MAX_PRICE_TIERS = 10;
const MAX_COMBO_ITEMS = 10;
const IMAGE_KEY_PATTERN = /^p\/[a-f0-9-]{36}\.jpg$/;
const HEX_PATTERN = /^#[0-9a-f]{6}$/i;

// categorySlugs are the categories that exist in the database right now
export function validateProductInput(
  body: unknown,
  categorySlugs: string[],
): { ok: true; value: ProductInput } | { ok: false; errors: string[] } {
  const source = asSource(body);
  const errors: string[] = [];

  const title = readText(source, 'title', 'el título', { max: 120, required: true }, errors);
  const category = String(source.category ?? '');
  if (!categorySlugs.includes(category)) errors.push('Elige una categoría válida.');

  const price = readInteger(source, 'price', 'el precio', { min: 1, max: MAX_PRICE }, errors);
  let compareAtPrice: number | null = null;
  if (source.compareAtPrice !== null && source.compareAtPrice !== undefined && source.compareAtPrice !== '') {
    compareAtPrice = readInteger(source, 'compareAtPrice', 'el precio anterior', { min: 1, max: MAX_PRICE }, errors);
    if (compareAtPrice <= price) errors.push('El precio anterior debe ser mayor que el precio actual.');
  }

  let suggestedPrice: number | null = null;
  if (source.suggestedPrice !== null && source.suggestedPrice !== undefined && source.suggestedPrice !== '') {
    suggestedPrice = readInteger(source, 'suggestedPrice', 'el precio sugerido', { min: 1, max: MAX_PRICE }, errors);
  }

  const priceTiers = readPriceTiers(source.priceTiers, price, errors);

  const shortDescription = readText(source, 'shortDescription', 'la descripción corta', { max: 300 }, errors);
  const howToUse = readText(source, 'howToUse', 'el texto de para qué sirve', { max: 3000 }, errors);
  const specs = readText(source, 'specs', 'las especificaciones', { max: 3000 }, errors);
  const warranty = readText(source, 'warranty', 'la garantía', { max: 1000 }, errors);

  const videoUrl = readText(source, 'videoUrl', 'el link del video', { max: 300 }, errors);
  if (videoUrl && !videoUrl.startsWith('https://')) errors.push('El link del video debe empezar por https://');

  const tags = readText(source, 'tags', 'las etiquetas', { max: 200 }, errors)
    .split(',')
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean);

  const images = Array.isArray(source.images) ? source.images.filter((key): key is string => typeof key === 'string') : [];
  if (images.length > MAX_IMAGES) errors.push(`Máximo ${MAX_IMAGES} fotos por producto.`);
  if (images.some((key) => !IMAGE_KEY_PATTERN.test(key))) errors.push('Hay una foto inválida; vuelve a subirla.');

  const rawVariants = Array.isArray(source.variants) ? source.variants : [];
  if (rawVariants.length === 0) errors.push('Agrega al menos un color (o "Único" si no tiene colores).');
  if (rawVariants.length > MAX_VARIANTS) errors.push(`Máximo ${MAX_VARIANTS} colores por producto.`);

  const variants = rawVariants.slice(0, MAX_VARIANTS).map((rawVariant, index) => {
    const variantSource = asSource(rawVariant);
    const label = `Color ${index + 1}`;
    const colorHex = String(variantSource.colorHex ?? '');
    if (colorHex && !HEX_PATTERN.test(colorHex)) errors.push(`${label}: el tono no es válido.`);

    const imageKey = String(variantSource.imageKey ?? '');
    if (imageKey && !images.includes(imageKey)) errors.push(`${label}: la foto elegida ya no está en el producto.`);

    const rawId = Number(variantSource.id);
    return {
      id: Number.isInteger(rawId) && rawId > 0 ? rawId : null,
      colorName: readText(variantSource, 'colorName', `el nombre del color ${index + 1}`, { max: 40, required: true }, errors),
      colorHex,
      imageKey,
      stock: readInteger(variantSource, 'stock', `el stock del color ${index + 1}`, { min: 0, max: 100_000 }, errors),
    };
  });

  const rawComboItems = Array.isArray(source.comboItems) ? source.comboItems : [];
  const comboItems = [...new Set(rawComboItems.map(Number))];
  if (comboItems.some((id) => !Number.isSafeInteger(id) || id < 1)) errors.push('Hay un producto inválido en el combo.');
  if (comboItems.length > MAX_COMBO_ITEMS) errors.push(`Un combo puede incluir máximo ${MAX_COMBO_ITEMS} productos.`);

  const colorNames = variants.map((variant) => variant.colorName.toLowerCase());
  if (new Set(colorNames).size !== colorNames.length) errors.push('Hay colores repetidos.');

  if (errors.length > 0) return { ok: false, errors: [...new Set(errors)] };

  return {
    ok: true,
    value: {
      title,
      category,
      price,
      compareAtPrice,
      suggestedPrice,
      priceTiers,
      shortDescription,
      howToUse,
      specs,
      warranty,
      videoUrl,
      tags,
      images,
      isActive: source.isActive === true,
      isFeatured: source.isFeatured === true,
      isNew: source.isNew === true,
      comboItems,
      variants,
    },
  };
}

// Precios por cantidad: cada escalón dice desde cuántas unidades aplica un precio por unidad menor o igual al normal
function readPriceTiers(value: unknown, price: number, errors: string[]): PriceTier[] {
  const rawTiers = Array.isArray(value) ? value : [];
  if (rawTiers.length > MAX_PRICE_TIERS) errors.push(`Máximo ${MAX_PRICE_TIERS} precios por cantidad.`);

  const tiers = rawTiers.slice(0, MAX_PRICE_TIERS).map((rawTier, index) => {
    const tierSource = asSource(rawTier);
    return {
      quantity: readInteger(tierSource, 'quantity', `la cantidad del precio por cantidad ${index + 1}`, { min: 1, max: 999 }, errors),
      unitPrice: readInteger(tierSource, 'unitPrice', `el precio por cantidad ${index + 1}`, { min: 1, max: MAX_PRICE }, errors),
    };
  });

  tiers.sort((a, b) => a.quantity - b.quantity);
  if (new Set(tiers.map((tier) => tier.quantity)).size !== tiers.length) errors.push('Hay cantidades repetidas en los precios por cantidad.');
  if (tiers.some((tier) => tier.unitPrice > price)) errors.push('Un precio por cantidad no puede ser mayor que el precio normal.');
  return tiers;
}
