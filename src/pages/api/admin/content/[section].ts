import type { APIRoute } from 'astro';
import { recordAdminChange } from '../../../../lib/admin-log';
import { sectionDef, validateSection } from '../../../../lib/content';
import { saveSiteSection } from '../../../../lib/db';
import { getDb } from '../../../../lib/server/supabase';

export const PUT: APIRoute = async (context) => {
  const section = sectionDef(context.params.section ?? '');
  if (!section) return Response.json({ errors: ['Sección desconocida.'] }, { status: 404 });

  const body = await context.request.json().catch(() => null);
  const result = validateSection(section.key, body);
  if (!result.ok) return Response.json({ errors: result.errors }, { status: 400 });

  await saveSiteSection(getDb(), section.key, result.value);
  await recordAdminChange(context, 'content.update', section.title);
  return Response.json({ ok: true });
};
