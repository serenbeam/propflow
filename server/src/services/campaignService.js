import { createAdminClient } from '../config.js';
import { AppError } from '../middleware/errorHandler.js';

function slugify(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// D-07: slugify name + suffix -2, -3, ... to keep slugs unique.
async function uniqueSlug(supabase, name) {
  const base = slugify(name) || 'campaign';
  let candidate = base;
  let suffix = 2;
  for (;;) {
    const { data } = await supabase
      .from('campaigns')
      .select('id')
      .eq('slug', candidate)
      .maybeSingle();
    if (!data) {
      return candidate;
    }
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
}

export async function createCampaign(input) {
  const supabase = createAdminClient();
  const slug = await uniqueSlug(supabase, input.name);

  const { data, error } = await supabase
    .from('campaigns')
    .insert({
      name: input.name,
      slug,
      property_name: input.property_name,
      property_description: input.property_description,
      price: input.price,
      currency: input.currency,
      location: input.location,
      image_url: input.image_url,
      status: 'active',
    })
    .select('*')
    .single();

  if (error) {
    throw new AppError(500, 'CAMPAIGN_CREATE_FAILED', 'Failed to create campaign');
  }
  return data;
}

export async function listActiveCampaigns() {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('campaigns')
    .select('*')
    .eq('status', 'active')
    .order('created_at', { ascending: false });

  if (error) {
    throw new AppError(500, 'CAMPAIGN_LIST_FAILED', 'Failed to list campaigns');
  }
  return data ?? [];
}

export async function getCampaignById(id) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('campaigns')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new AppError(500, 'CAMPAIGN_GET_FAILED', 'Failed to load campaign');
  }
  return data ?? null;
}

export async function getActiveCampaignBySlug(slug) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('campaigns')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'active')
    .maybeSingle();

  if (error) {
    throw new AppError(500, 'CAMPAIGN_GET_FAILED', 'Failed to load campaign');
  }
  return data ?? null;
}

// D-07: slug never changes on edit (name edit keeps the original slug).
export async function updateCampaign(id, input) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('campaigns')
    .update(input)
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) {
    throw new AppError(500, 'CAMPAIGN_UPDATE_FAILED', 'Failed to update campaign');
  }
  return data ?? null;
}
