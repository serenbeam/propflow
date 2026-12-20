import { vi, describe, it, expect, beforeEach } from 'vitest';
import { resetSupabaseMock, queueFrom } from './helpers.js';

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
  generated_caption: 'SECRET INTERNAL CAPTION',
  status: 'active',
  created_at: '2026-12-18T00:00:00.000Z',
};

beforeEach(() => {
  resetSupabaseMock();
});

describe('Public Campaign API', () => {
  it('returns only public fields for an active campaign (N-1)', async () => {
    queueFrom('campaigns', { data: campaign });

    const res = await request(app).get('/api/public/campaigns/lakeview-house');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      slug: 'lakeview-house',
      name: 'Lakeview House',
      property_name: 'Lakeview House',
      property_description: 'A beautiful house by the lake.',
      price: 1500000,
      currency: 'IDR',
      location: 'Toba',
      image_url: 'https://example.com/photo.jpg',
    });
    expect(res.body.data).not.toHaveProperty('generated_caption');
    expect(res.body.data).not.toHaveProperty('status');
    expect(res.body.data).not.toHaveProperty('id');
  });

  it('returns 404 for a missing or inactive campaign', async () => {
    queueFrom('campaigns', { data: null });

    const res = await request(app).get('/api/public/campaigns/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
