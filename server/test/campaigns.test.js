import { vi, describe, it, expect, beforeEach } from 'vitest';
import { resetSupabaseMock, queueFrom, mockAdminUser } from './helpers.js';

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => globalThis.__supabaseMock.client,
}));

import request from 'supertest';
import { app } from '../src/app.js';

const campaign = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Lakeview House',
  slug: 'lakeview-house',
  property_name: 'Lakeview House',
  property_description: 'A beautiful house by the lake.',
  price: 1500000,
  currency: 'IDR',
  location: 'Toba',
  image_url: 'https://example.com/photo.jpg',
  status: 'active',
  created_at: '2026-12-18T00:00:00.000Z',
};

const createBody = {
  name: 'Lakeview House',
  property_name: 'Lakeview House',
  property_description: 'A beautiful house by the lake.',
  price: 1500000,
  currency: 'IDR',
  location: 'Toba',
  image_url: 'https://example.com/photo.jpg',
};

beforeEach(() => {
  resetSupabaseMock();
});

describe('Campaign API (admin)', () => {
  it('creates a campaign with a unique slug and active status', async () => {
    mockAdminUser();
    // 1st from('campaigns') = slug uniqueness check; 2nd = insert result.
    queueFrom('campaigns', { data: null }, { data: campaign });

    const res = await request(app)
      .post('/api/campaigns')
      .set('Authorization', 'Bearer admin.token')
      .send(createBody);

    expect(res.status).toBe(201);
    expect(res.body.data.campaign.slug).toBe('lakeview-house');
    expect(res.body.data.campaign.status).toBe('active');
  });

  it('lists only active campaigns', async () => {
    mockAdminUser();
    queueFrom('campaigns', { data: [campaign] });

    const res = await request(app)
      .get('/api/campaigns')
      .set('Authorization', 'Bearer admin.token');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].id).toBe(campaign.id);
  });

  it('returns a single campaign by id', async () => {
    mockAdminUser();
    queueFrom('campaigns', { data: campaign });

    const res = await request(app)
      .get(`/api/campaigns/${campaign.id}`)
      .set('Authorization', 'Bearer admin.token');

    expect(res.status).toBe(200);
    expect(res.body.data.campaign.id).toBe(campaign.id);
  });

  it('returns 404 for a missing campaign', async () => {
    mockAdminUser();
    queueFrom('campaigns', { data: null });

    const res = await request(app)
      .get(`/api/campaigns/${campaign.id}`)
      .set('Authorization', 'Bearer admin.token');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('updates a campaign and keeps the slug unchanged (D-07)', async () => {
    mockAdminUser();
    queueFrom('campaigns', {
      data: { ...campaign, name: 'Lakeview Villa', slug: 'lakeview-house' },
    });

    const res = await request(app)
      .patch(`/api/campaigns/${campaign.id}`)
      .set('Authorization', 'Bearer admin.token')
      .send({ name: 'Lakeview Villa' });

    expect(res.status).toBe(200);
    expect(res.body.data.campaign.name).toBe('Lakeview Villa');
    expect(res.body.data.campaign.slug).toBe('lakeview-house');
  });

  it('rejects a non-https image_url with 422', async () => {
    mockAdminUser();

    const res = await request(app)
      .post('/api/campaigns')
      .set('Authorization', 'Bearer admin.token')
      .send({ ...createBody, image_url: 'http://example.com/photo.jpg' });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.fields.image_url).toBeDefined();
  });
});
