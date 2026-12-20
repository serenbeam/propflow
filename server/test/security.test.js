import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  resetSupabaseMock,
  queueFrom,
  mockAdminUser,
  mockNonAdminUser,
  mockInvalidToken,
} from './helpers.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => globalThis.__supabaseMock.client,
}));

import request from 'supertest';
import { app } from '../src/app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const campaignId = '11111111-1111-4111-8111-111111111111';
const leadId = '22222222-2222-4222-8222-222222222222';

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

const validLeadBody = {
  name: 'John Doe',
  phone: '6281234567890',
  email: 'john@example.com',
  message: 'I am interested',
};

function parseEnv(file) {
  const map = {};
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx === -1) continue;
    map[trimmed.slice(0, idx).trim()] = trimmed.slice(idx + 1).trim();
  }
  return map;
}

beforeEach(() => {
  resetSupabaseMock();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Security tests (10 minimum, docs/security.md §7)', () => {
  it('1. GET /api/campaigns without header → 401', async () => {
    const res = await request(app).get('/api/campaigns');
    expect(res.status).toBe(401);
  });

  it('2. broken token → 401', async () => {
    mockInvalidToken();
    const res = await request(app)
      .get('/api/campaigns')
      .set('Authorization', 'Bearer broken.token');
    expect(res.status).toBe(401);
  });

  it('3. non-admin token → 403', async () => {
    mockNonAdminUser();
    const res = await request(app)
      .get('/api/campaigns')
      .set('Authorization', 'Bearer member.token');
    expect(res.status).toBe(403);
  });

  it('4. access :id without/invalid token → 401/403', async () => {
    const noToken = await request(app).get(`/api/campaigns/${campaignId}`);
    expect(noToken.status).toBe(401);

    mockNonAdminUser();
    const nonAdmin = await request(app)
      .get(`/api/campaigns/${campaignId}`)
      .set('Authorization', 'Bearer member.token');
    expect(nonAdmin.status).toBe(403);
  });

  it('5. invalid payload (phone +62/0, bad email, non-https url) → 422', async () => {
    queueFrom('campaigns', { data: campaign });

    const badPhone = await request(app)
      .post('/api/public/campaigns/lakeview-house/leads')
      .send({ ...validLeadBody, phone: '+6281234567890' });
    expect(badPhone.status).toBe(422);

    const zeroPrefix = await request(app)
      .post('/api/public/campaigns/lakeview-house/leads')
      .send({ ...validLeadBody, phone: '081234567890' });
    expect(zeroPrefix.status).toBe(422);

    const badEmail = await request(app)
      .post('/api/public/campaigns/lakeview-house/leads')
      .send({ ...validLeadBody, email: 'not-an-email' });
    expect(badEmail.status).toBe(422);

    mockAdminUser();
    const badUrl = await request(app)
      .post('/api/campaigns')
      .set('Authorization', 'Bearer admin.token')
      .send({
        name: 'X',
        property_name: 'X',
        property_description: 'X',
        price: 1,
        currency: 'IDR',
        location: 'X',
        image_url: 'http://example.com/photo.jpg',
      });
    expect(badUrl.status).toBe(422);
  });

  it('6. lead message <script> is handled as plain text (no HTML reflection)', async () => {
    const script = '<script>alert(1)</script>';
    queueFrom('campaigns', { data: campaign });
    queueFrom('leads', { data: { id: leadId } });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 200 }));

    const create = await request(app)
      .post('/api/public/campaigns/lakeview-house/leads')
      .send({ ...validLeadBody, message: script });
    expect(create.status).toBe(201);

    mockAdminUser();
    queueFrom('leads', {
      data: [
        {
          id: leadId,
          campaign_id: campaignId,
          name: 'John Doe',
          email: 'john@example.com',
          phone: '6281234567890',
          message: script,
          follow_up_status: 'pending',
          follow_up_message: null,
          created_at: '2026-12-18T00:00:00.000Z',
        },
      ],
    });
    queueFrom('campaigns', {
      data: [
        { id: campaignId, name: 'Lakeview House', slug: 'lakeview-house', status: 'active' },
      ],
    });

    const list = await request(app)
      .get('/api/leads')
      .set('Authorization', 'Bearer admin.token');
    expect(list.status).toBe(200);
    // The API returns the value verbatim as a string; the React UI renders it
    // as text (no dangerouslySetInnerHTML), preventing XSS.
    expect(list.body.data[0].message).toBe(script);
  });

  it("7. search ' OR 1=1-- / % / _ / apostrophe does not change behavior", async () => {
    mockAdminUser();
    queueFrom('leads', { data: [] });
    queueFrom('campaigns', { data: [] });

    for (const term of ["' OR 1=1--", '%', '_', "O'Brien"]) {
      const res = await request(app)
        .get('/api/leads')
        .query({ search: term })
        .set('Authorization', 'Bearer admin.token');
      expect(res.status).toBe(200);
    }
  });

  it('8. duplicate lead (same phone for same campaign) → 409', async () => {
    queueFrom('campaigns', { data: campaign });
    queueFrom('leads', {
      data: null,
      error: {
        code: '23505',
        message:
          'duplicate key value violates unique constraint "leads_campaign_phone_unique"',
      },
    });

    const res = await request(app)
      .post('/api/public/campaigns/lakeview-house/leads')
      .send(validLeadBody);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_LEAD');
  });

  it('9. RLS deny-all present in migration + no secrets in env examples (grep secret)', () => {
    const migration = readFileSync(
      path.resolve(__dirname, '../../supabase/migrations/0001_init.sql'),
      'utf8',
    );
    expect(migration).toMatch(/enable row level security/i);
    expect(migration).toMatch(/revoke all/i);

    const serverEnv = parseEnv(path.resolve(__dirname, '../.env.example'));
    const rootEnv = parseEnv(path.resolve(__dirname, '../../.env.example'));

    for (const key of ['SUPABASE_SERVICE_ROLE_KEY', 'AI_API_KEY', 'N8N_SHARED_SECRET']) {
      expect(serverEnv[key]).toBe('');
    }
    expect(rootEnv['VITE_SUPABASE_ANON_KEY']).toBe('');
  });

  it('10. callback without/wrong secret → 401', async () => {
    const noSecret = await request(app)
      .post('/api/internal/followups/result')
      .send({ lead_id: leadId, status: 'failed' });
    expect(noSecret.status).toBe(401);

    const wrongSecret = await request(app)
      .post('/api/internal/followups/result')
      .set('X-Internal-Secret', 'wrong-secret')
      .send({ lead_id: leadId, status: 'failed' });
    expect(wrongSecret.status).toBe(401);
  });
});
