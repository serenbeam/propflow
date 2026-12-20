import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { resetSupabaseMock, queueFrom, mockAdminUser } from './helpers.js';

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => globalThis.__supabaseMock.client,
}));

import request from 'supertest';
import { app } from '../src/app.js';

const campaignId = '11111111-1111-4111-8111-111111111111';

const campaign = {
  id: campaignId,
  name: 'Lakeview House',
  property_name: 'Lakeview House',
  property_description: 'A beautiful house by the lake.',
  price: 1500000,
  currency: 'IDR',
  location: 'Toba',
};

beforeEach(() => {
  resetSupabaseMock();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AI Caption API (admin)', () => {
  it('generates a caption (3 sections) via DeepSeek', async () => {
    mockAdminUser();
    queueFrom('campaigns', { data: campaign });

    const caption =
      'Description: ...\nMarketing Caption: ...\nHashtags: ...';
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          choices: [{ message: { content: caption } }],
        }),
      }),
    );

    const res = await request(app)
      .post('/api/ai/generate-caption')
      .set('Authorization', 'Bearer admin.token')
      .send({ campaign_id: campaignId });

    expect(res.status).toBe(200);
    expect(res.body.data.caption).toBe(caption);
  });

  it('returns 502 when DeepSeek fails', async () => {
    mockAdminUser();
    queueFrom('campaigns', { data: campaign });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }));

    const res = await request(app)
      .post('/api/ai/generate-caption')
      .set('Authorization', 'Bearer admin.token')
      .send({ campaign_id: campaignId });

    expect(res.status).toBe(502);
    expect(res.body.error.code).toBe('AI_GENERATION_FAILED');
  });

  it('returns 404 for a missing campaign', async () => {
    mockAdminUser();
    queueFrom('campaigns', { data: null });

    const res = await request(app)
      .post('/api/ai/generate-caption')
      .set('Authorization', 'Bearer admin.token')
      .send({ campaign_id: campaignId });

    expect(res.status).toBe(404);
  });
});
