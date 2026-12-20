import { createAdminClient } from '../config.js';
import { AppError } from '../middleware/errorHandler.js';

export const LEAD_SELECT =
  'id, campaign_id, name, email, phone, message, follow_up_status, follow_up_message, created_at';

export async function createPublicLead(campaign, input) {
  const supabase = createAdminClient();
  const phone = input.phone.trim();

  const { data, error } = await supabase
    .from('leads')
    .insert({
      campaign_id: campaign.id,
      name: input.name,
      email: input.email ? input.email : null,
      phone,
      phone_normalized: phone,
      message: input.message ? input.message : null,
    })
    .select('id, name, message')
    .single();

  if (error) {
    // Unique violation `leads_campaign_phone_unique` (code 23505) → 409.
    if (
      error.code === '23505' &&
      String(error.message ?? '').includes('leads_campaign_phone_unique')
    ) {
      throw new AppError(
        409,
        'DUPLICATE_LEAD',
        'A lead with this phone already exists for this campaign',
      );
    }
    throw new AppError(500, 'LEAD_CREATE_FAILED', 'Failed to create lead');
  }
  return data;
}

export async function markLeadFailed(leadId) {
  const supabase = createAdminClient();
  await supabase
    .from('leads')
    .update({ follow_up_status: 'failed' })
    .eq('id', leadId);
}

export async function getLeadById(id) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('leads')
    .select(`${LEAD_SELECT}, campaigns(id, name, property_name, slug)`)
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new AppError(500, 'LEAD_GET_FAILED', 'Failed to load lead');
  }
  return data ?? null;
}

// Internal callback state machine (D-13 / N-2).
export async function handleCallback({
  lead_id,
  status,
  follow_up_message,
  error_code,
}) {
  const supabase = createAdminClient();

  const { data: updated, error } = await supabase
    .from('leads')
    .update({
      follow_up_status: status,
      follow_up_message: status === 'processed' ? follow_up_message : null,
    })
    .eq('id', lead_id)
    .eq('follow_up_status', 'pending')
    .select('id')
    .maybeSingle();

  if (error) {
    throw new AppError(500, 'CALLBACK_FAILED', 'Failed to process callback');
  }

  if (updated) {
    return { status: 200 };
  }

  const { data: current, error: readError } = await supabase
    .from('leads')
    .select('follow_up_status, follow_up_message')
    .eq('id', lead_id)
    .maybeSingle();

  if (readError) {
    throw new AppError(500, 'CALLBACK_FAILED', 'Failed to process callback');
  }
  if (!current) {
    throw new AppError(404, 'NOT_FOUND', 'Lead not found');
  }

  if (current.follow_up_status === status) {
    if (status === 'processed') {
      if (current.follow_up_message === follow_up_message) {
        return { status: 200 }; // idempotent replay
      }
      return { status: 409, message: 'Conflicting follow-up result' };
    }
    // failed replay with the same status → idempotent 200 (N-2).
    void error_code;
    return { status: 200 };
  }

  return { status: 409, message: 'Conflicting follow-up result' };
}
