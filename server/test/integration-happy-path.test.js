import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { resetSupabaseMock, queueFrom, mockAdminUser } from './helpers.js';

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => globalThis.__supabaseMock.client,
}));

import request from 'supertest';
import { app } from '../src/app.js';

const campaignId = '11111111-1111-4111-8111-111111111111';
const leadId = '22222222-2222-4222-8222-222222222222';
const SECRET = 'test-shared-secret';

const campaign = {
  id: campaignId,
  name: 'Lakeview House',
  slug: 'lakeview-house',
  property_name: 'Lakeview House',
  property_description: 'A beautiful house by the lake.',
  price: 1500000,
  currency: 'IDR',
  location: 'Toba',
  image_url: 'https://example.com/photo.jpg',
  status: 'active',
};

beforeEach(() => {
  resetSupabaseMock();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('API integration happy path (PF-026, mock external)', () => {
  it('admin creates campaign → public lead → n8n webhook → callback → dashboard/leads', async () => {
    // 1) Admin creates campaign.
    mockAdminUser();
    queueFrom('campaigns', { data: null }, { data: campaign });

    const created = await request(app)
      .post('/api/campaigns')
      .set('Authorization', 'Bearer admin.token')
      .send({
        name: 'Lakeview House',
        property_name: 'Lakeview House',
        property_description: 'A beautiful house by the lake.',
        price: 1500000,
        currency: 'IDR',
        location: 'Toba',
        image_url: 'https://example.com/photo.jpg',
      });
    expect(created.status).toBe(201);
    expect(created.body.data.campaign.slug).toBe('lakeview-house');

    // 2) Public fetches the active campaign.
    queueFrom('campaigns', { data: campaign });
    const publicCampaign = await request(app).get(
      '/api/public/campaigns/lakeview-house',
    );
    expect(publicCampaign.status).toBe(200);
    expect(publicCampaign.body.data.name).toBe('Lakeview House');

    // 3) Public submits a lead; n8n webhook is mocked as accepted (200).
    queueFrom('campaigns', { data: campaign });
    queueFrom('leads', { data: { id: leadId } });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 200 }));

    const lead = await request(app)
      .post('/api/public/campaigns/lakeview-house/leads')
      .send({
        name: 'John Doe',
        phone: '6281234567890',
        email: 'john@example.com',
        message: 'I am interested',
      });
    expect(lead.status).toBe(201);
    expect(lead.body.data.id).toBe(leadId);

    // 4) n8n callback marks the lead as processed.
    queueFrom('leads', { data: { id: leadId } });
    const callback = await request(app)
      .post('/api/internal/followups/result')
      .set('X-Internal-Secret', SECRET)
      .send({ lead_id: leadId, status: 'processed', follow_up_message: 'Drafted' });
    expect(callback.status).toBe(200);

    // 5) Dashboard reflects the processed lead.
    mockAdminUser();
    queueFrom(
      'leads',
      { count: 1 },
      { count: 1 },
      { count: 0 },
      {
        data: [
          {
            id: leadId,
            campaign_id: campaignId,
            name: 'John Doe',
            email: 'john@example.com',
            phone: '6281234567890',
            message: 'I am interested',
            follow_up_status: 'processed',
            follow_up_message: 'Drafted',
            created_at: '2026-12-18T00:00:00.000Z',
          },
        ],
      },
    );
    queueFrom(
      'campaigns',
      { count: 1 },
      { data: [{ id: campaignId, name: 'Lakeview House' }] },
    );

    const dashboard = await request(app)
      .get('/api/dashboard')
      .set('Authorization', 'Bearer admin.token');
    expect(dashboard.status).toBe(200);
    expect(dashboard.body.data.total_leads).toBe(1);
    expect(dashboard.body.data.processed_leads).toBe(1);
    expect(dashboard.body.data.pending_leads).toBe(0);

    // 6) Leads list shows the processed lead with campaign_name.
    queueFrom('leads', {
      data: [
        {
          id: leadId,
          campaign_id: campaignId,
          name: 'John Doe',
          email: 'john@example.com',
          phone: '6281234567890',
          message: 'I am interested',
          follow_up_status: 'processed',
          follow_up_message: 'Drafted',
          created_at: '2026-12-18T00:00:00.000Z',
        },
      ],
    });
    queueFrom('campaigns', {
      data: [
        { id: campaignId, name: 'Lakeview House', slug: 'lakeview-house', status: 'active' },
      ],
    });

    const leads = await request(app)
      .get('/api/leads')
      .set('Authorization', 'Bearer admin.token');
    expect(leads.status).toBe(200);
    expect(leads.body.data[0].follow_up_status).toBe('processed');
    expect(leads.body.data[0].campaign_name).toBe('Lakeview House');
  });
});
