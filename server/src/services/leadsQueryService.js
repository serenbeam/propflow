import { createAdminClient } from '../config.js';
import { AppError } from '../middleware/errorHandler.js';
import { LEAD_SELECT } from './leadService.js';

function escapeLike(value) {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export async function listLeads({ search, campaignId, status }) {
  const supabase = createAdminClient();

  let rows = [];

  if (search) {
    // Security: three separate ilike queries, no `.or()` interpolation.
    const pattern = `%${escapeLike(search)}%`;
    const results = await Promise.all([
      supabase.from('leads').select(LEAD_SELECT).ilike('name', pattern),
      supabase.from('leads').select(LEAD_SELECT).ilike('phone', pattern),
      supabase
        .from('leads')
        .select(LEAD_SELECT)
        .ilike('phone_normalized', pattern),
    ]);

    const merged = new Map();
    for (const { data, error } of results) {
      if (error) {
        throw new AppError(500, 'LEAD_LIST_FAILED', 'Failed to list leads');
      }
      for (const row of data ?? []) {
        merged.set(row.id, row);
      }
    }
    rows = Array.from(merged.values());
  } else {
    const { data, error } = await supabase
      .from('leads')
      .select(LEAD_SELECT)
      .order('created_at', { ascending: false });
    if (error) {
      throw new AppError(500, 'LEAD_LIST_FAILED', 'Failed to list leads');
    }
    rows = data ?? [];
  }

  if (campaignId) {
    rows = rows.filter((r) => r.campaign_id === campaignId);
  }
  if (status) {
    rows = rows.filter((r) => r.follow_up_status === status);
  }

  rows.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  // Attach campaign names (flat `campaign_name` in the lead object).
  const campaignIds = [...new Set(rows.map((r) => r.campaign_id))];
  const campaignMap = new Map();
  if (campaignIds.length > 0) {
    const { data: campaigns, error } = await supabase
      .from('campaigns')
      .select('id, name, property_name, slug, status')
      .in('id', campaignIds);
    if (error) {
      throw new AppError(500, 'LEAD_LIST_FAILED', 'Failed to list leads');
    }
    for (const c of campaigns ?? []) {
      campaignMap.set(c.id, c);
    }
  }

  const leads = rows.map((r) => ({
    ...r,
    campaign_name: campaignMap.get(r.campaign_id)?.name ?? null,
  }));

  // D-11: meta.campaign_options for the filter dropdown.
  const { data: options } = await supabase
    .from('campaigns')
    .select('id, name, status')
    .order('name', { ascending: true });

  return { leads, campaignOptions: options ?? [] };
}
