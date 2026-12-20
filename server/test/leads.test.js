import { vi, describe, it, expect, beforeEach } from 'vitest';
import { resetSupabaseMock, queueFrom, mockAdminUser } from './helpers.js';

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => globalThis.__supabaseMock.client,
}));

import request from 'supertest';
import { app } from '../src/app.js';

const campaignId = '11111111-1111-4111-8111-111111111111';
const leadId = '22222222-2222-4222-8222-222222222222';

const campaign = {
  id: campaignId,
  name: 'Lakeview House',
  property_name: 'Lakeview House',
  slug: 'lakeview-house',
  status: 'active',
};

const lead = {
  id: leadId,
  campaign_id: campaignId,
  name: 'John Doe',
  email: 'john@example.com',
  phone: '6281234567890',
  message: 'I am interested',
  follow_up_status: 'pending',
  follow_up_message: null,
  created_at: '2026-12-18T00:00:00.000Z',
};

beforeEach(() => {
  resetSupabaseMock();
  mockAdminUser();
});

describe('Leads API (admin)', () => {
  it('lists leads with campaign_name and meta.campaign_options (D-11)', async () => {
    queueFrom('leads', { data: [lead] });
    queueFrom(
      'campaigns',
      { data: [campaign] },
      { data: [{ id: campaignId, name: 'Lakeview House', status: 'active' }] },
    );

    const res = await request(app)
      .get('/api/leads')
      .set('Authorization', 'Bearer admin.token');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].campaign_name).toBe('Lakeview House');
    expect(res.body.data[0]).not.toHaveProperty('phone_normalized');
    expect(res.body.meta.campaign_options).toEqual([
      { id: campaignId, name: 'Lakeview House', status: 'active' },
    ]);
  });

  it('handles search safely (no .or() interpolation)', async () => {
    queueFrom('leads', { data: [lead] });
    queueFrom('campaigns', { data: [campaign] });

    const res = await request(app)
      .get('/api/leads')
      .query({ search: "%' OR 1=1--" })
      .set('Authorization', 'Bearer admin.token');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
  });

  it('filters by status and campaign_id', async () => {
    queueFrom('leads', { data: [lead] });
    queueFrom('campaigns', { data: [campaign] });

    const res = await request(app)
      .get('/api/leads')
      .query({ campaign_id: campaignId, status: 'pending' })
      .set('Authorization', 'Bearer admin.token');

    expect(res.status).toBe(200);
  });

  it('returns a lead with its campaign by id', async () => {
    queueFrom('leads', {
      data: {
        ...lead,
        campaigns: {
          id: campaignId,
          name: 'Lakeview House',
          property_name: 'Lakeview House',
          slug: 'lakeview-house',
        },
      },
    });

    const res = await request(app)
      .get(`/api/leads/${leadId}`)
      .set('Authorization', 'Bearer admin.token');

    expect(res.status).toBe(200);
    expect(res.body.data.campaign.slug).toBe('lakeview-house');
    expect(res.body.data.campaign.name).toBe('Lakeview House');
    expect(res.body.data).not.toHaveProperty('phone_normalized');
  });

  it('returns 404 for a missing lead', async () => {
    queueFrom('leads', { data: null });

    const res = await request(app)
      .get(`/api/leads/${leadId}`)
      .set('Authorization', 'Bearer admin.token');

    expect(res.status).toBe(404);
  });
});
