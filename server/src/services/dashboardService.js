import { createAdminClient } from '../config.js';
import { AppError } from '../middleware/errorHandler.js';
import { LEAD_SELECT } from './leadService.js';

async function count(supabase, table, filter) {
  let query = supabase.from(table).select('id', { count: 'exact', head: true });
  if (filter) {
    query = query.eq(filter.column, filter.value);
  }
  const { count, error } = await query;
  if (error) {
    throw new AppError(500, 'DASHBOARD_FAILED', 'Failed to load dashboard');
  }
  return count ?? 0;
}

export async function getDashboard() {
  const supabase = createAdminClient();

  const [totalLeads, activeCampaigns, processedLeads, pendingLeads] =
    await Promise.all([
      count(supabase, 'leads'),
      count(supabase, 'campaigns', { column: 'status', value: 'active' }),
      count(supabase, 'leads', {
        column: 'follow_up_status',
        value: 'processed',
      }),
      count(supabase, 'leads', {
        column: 'follow_up_status',
        value: 'pending',
      }),
    ]);

  const { data: recent, error } = await supabase
    .from('leads')
    .select(LEAD_SELECT)
    .order('created_at', { ascending: false })
    .limit(5);

  if (error) {
    throw new AppError(500, 'DASHBOARD_FAILED', 'Failed to load dashboard');
  }

  const campaignIds = [...new Set((recent ?? []).map((r) => r.campaign_id))];
  const campaignMap = new Map();
  if (campaignIds.length > 0) {
    const { data: campaigns } = await supabase
      .from('campaigns')
      .select('id, name')
      .in('id', campaignIds);
    for (const c of campaigns ?? []) {
      campaignMap.set(c.id, c.name);
    }
  }

  const recentLeads = (recent ?? []).map((r) => ({
    ...r,
    campaign_name: campaignMap.get(r.campaign_id) ?? null,
  }));

  return {
    total_leads: totalLeads,
    active_campaigns: activeCampaigns,
    processed_leads: processedLeads,
    pending_leads: pendingLeads,
    recent_leads: recentLeads,
  };
}
