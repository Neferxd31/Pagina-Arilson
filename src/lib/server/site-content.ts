import { DEFAULT_CONTENT, type SiteContent } from '../content';
import { getSiteContent } from '../db';
import { getDb } from './supabase';

// The page and its layout both need the content; locals keeps it to one query per request.
// If the database fails the store still renders with the default texts (the 500 page uses this layout too)
export function loadSiteContent(locals: App.Locals): Promise<SiteContent> {
  locals.siteContent ??= getSiteContent(getDb()).catch((error) => {
    console.error('Site content unavailable, using defaults', error);
    return structuredClone(DEFAULT_CONTENT);
  });
  return locals.siteContent;
}
