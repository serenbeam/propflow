import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { resetSupabaseMock, queueFrom } from './helpers.js';

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => globalThis.__supabaseMock.client,
}));

import request from 'supertest';
import { app } from '../src/app.js';
import { buildPayload } from '../src/services/n8nService.js';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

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
};

const leadId = '22222222-2222-4222-8222-222222222222';

const validBody = {
  name: 'John Doe',
  phone: '6281234567890',
  email: 'john@example.com',
  message: 'I am interested',
};

beforeEach(() => {
  resetSupabaseMock();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('n8n payload whitelist (D-25)', () => {
  it('builds a payload without phone or email', () => {
    const payload = buildPayload({
      lead: { id: leadId, name: 'John Doe', message: 'Hi' },
      campaign,
      callbackUrl: 'http://localhost:3001/api/internal/followups/result',
    });

    expect(payload).toEqual({
      lead_id: leadId,
      lead_name: 'John Doe',
      lead_message: 'Hi',
      property_name: 'Lakeview House',
      location: 'Toba',
      price: '1500000',
      currency: 'IDR',
      callback_url: 'http://localhost:3001/api/internal/followups/result',
    });
    expect(payload).not.toHaveProperty('phone');
    expect(payload).not.toHaveProperty('phone_normalized');
    expect(payload).not.toHaveProperty('email');
  });
});

describe('Public Lead API', () => {
  it('creates a lead and notifies n8n with a whitelist payload (no phone/email)', async () => {
    queueFrom('campaigns', { data: campaign });
    queueFrom('leads', {
      data: { id: leadId, name: 'John Doe', message: 'I am interested' },
    });

    const fetchMock = vi.fn().mockResolvedValue({ status: 200 });
    vi.stubGlobal('fetch', fetchMock);

    const res = await request(app)
      .post('/api/public/campaigns/lakeview-house/leads')
      .send(validBody);

    expect(res.status).toBe(201);
    expect(res.body.data.id).toBe(leadId);

    const sentBody = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(Object.keys(sentBody).sort()).toEqual([
      'callback_url',
      'currency',
      'lead_id',
      'lead_message',
      'lead_name',
      'location',
      'price',
      'property_name',
    ]);
    expect(sentBody.lead_id).toBe(leadId);
    expect(sentBody.lead_name).toBe('John Doe');
    expect(sentBody.lead_message).toBe('I am interested');
    expect(sentBody).not.toHaveProperty('phone');
    expect(sentBody).not.toHaveProperty('phone_normalized');
    expect(sentBody).not.toHaveProperty('email');
  });

  it('rejects a phone with +62 prefix with 422', async () => {
    const res = await request(app)
      .post('/api/public/campaigns/lakeview-house/leads')
      .send({ ...validBody, phone: '+6281234567890' });

    expect(res.status).toBe(422);
    expect(res.body.error.fields.phone).toBeDefined();
  });

  it('rejects a phone with 0 prefix with 422', async () => {
    const res = await request(app)
      .post('/api/public/campaigns/lakeview-house/leads')
      .send({ ...validBody, phone: '081234567890' });

    expect(res.status).toBe(422);
    expect(res.body.error.fields.phone).toBeDefined();
  });

  it('rejects an invalid email with 422', async () => {
    const res = await request(app)
      .post('/api/public/campaigns/lakeview-house/leads')
      .send({ ...validBody, email: 'not-an-email' });

    expect(res.status).toBe(422);
    expect(res.body.error.fields.email).toBeDefined();
  });

  it('returns 409 on duplicate lead (same phone for same campaign)', async () => {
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
      .send(validBody);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_LEAD');
  });

  it('returns 404 for an inactive or missing campaign', async () => {
    queueFrom('campaigns', { data: null });

    const res = await request(app)
      .post('/api/public/campaigns/lakeview-house/leads')
      .send(validBody);

    expect(res.status).toBe(404);
  });
});

describe('n8n workflow contract (static)', () => {
  const wfPath = path.resolve(__dirname, '../../n8n/workflow-lead-followup.json');

  it('uses $json.body for webhook fields and only $json.draft_message otherwise', () => {
    const raw = readFileSync(wfPath, 'utf8');
    const refs = [...raw.matchAll(/\$json\.([A-Za-z_][A-Za-z0-9_]*)/g)].map((m) => m[1]);
    const unexpected = refs.filter((n) => n !== 'body' && n !== 'draft_message');
    expect(unexpected).toEqual([]);
    for (const field of [
      'lead_name',
      'property_name',
      'location',
      'price',
      'currency',
      'lead_message',
      'callback_url',
      'lead_id',
    ]) {
      expect(raw).toContain('$json.body.' + field);
    }
    expect(raw).toContain('$json.draft_message');
  });

  it('keeps credential propflow-internal, headerAuth auth, and error wiring', () => {
    const wf = JSON.parse(readFileSync(wfPath, 'utf8'));
    const httpNodes = wf.nodes.filter((n) => n.type === 'n8n-nodes-base.httpRequest');
    expect(httpNodes).toHaveLength(2);
    for (const n of httpNodes) {
      expect(n.parameters.authentication).toBe('genericCredentialType');
      expect(n.parameters.genericAuthType).toBe('httpHeaderAuth');
      expect(n.credentials.httpHeaderAuth.id).toBe('propflow-internal');
      expect(n.parameters.headerParameters.parameters).toEqual([]);
    }
    const conn = wf.connections['Callback Processed'].main;
    expect(conn[0]).toEqual([]);
    expect(conn[1][0]).toMatchObject({
      node: 'Callback Failed',
      type: 'main',
      index: 0,
    });
  });
});
