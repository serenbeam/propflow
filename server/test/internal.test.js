import { vi, describe, it, expect, beforeEach } from 'vitest';
import { resetSupabaseMock, queueFrom } from './helpers.js';

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => globalThis.__supabaseMock.client,
}));

import request from 'supertest';
import { app } from '../src/app.js';

const leadId = '22222222-2222-4222-8222-222222222222';
const SECRET = 'test-shared-secret';

beforeEach(() => {
  resetSupabaseMock();
});

describe('Internal callback API (D-13)', () => {
  it('returns 401 without a secret', async () => {
    const res = await request(app)
      .post('/api/internal/followups/result')
      .send({ lead_id: leadId, status: 'failed' });

    expect(res.status).toBe(401);
  });

  it('returns 401 with a wrong secret', async () => {
    const res = await request(app)
      .post('/api/internal/followups/result')
      .set('X-Internal-Secret', 'wrong-secret')
      .send({ lead_id: leadId, status: 'failed' });

    expect(res.status).toBe(401);
  });

  it('transitions pending → processed with a message', async () => {
    queueFrom('leads', { data: { id: leadId } });

    const res = await request(app)
      .post('/api/internal/followups/result')
      .set('X-Internal-Secret', SECRET)
      .send({ lead_id: leadId, status: 'processed', follow_up_message: 'Drafted' });

    expect(res.status).toBe(200);
  });

  it('transitions pending → failed', async () => {
    queueFrom('leads', { data: { id: leadId } });

    const res = await request(app)
      .post('/api/internal/followups/result')
      .set('X-Internal-Secret', SECRET)
      .send({ lead_id: leadId, status: 'failed', error_code: 'WORKFLOW_ERROR' });

    expect(res.status).toBe(200);
  });

  it('requires follow_up_message when status is processed (422)', async () => {
    const res = await request(app)
      .post('/api/internal/followups/result')
      .set('X-Internal-Secret', SECRET)
      .send({ lead_id: leadId, status: 'processed' });

    expect(res.status).toBe(422);
  });

  it('is idempotent on identical processed replay (200)', async () => {
    queueFrom(
      'leads',
      { data: null }, // UPDATE matches 0 rows
      { data: { follow_up_status: 'processed', follow_up_message: 'Drafted' } },
    );

    const res = await request(app)
      .post('/api/internal/followups/result')
      .set('X-Internal-Secret', SECRET)
      .send({ lead_id: leadId, status: 'processed', follow_up_message: 'Drafted' });

    expect(res.status).toBe(200);
  });

  it('returns 409 on processed replay with a different message', async () => {
    queueFrom(
      'leads',
      { data: null },
      { data: { follow_up_status: 'processed', follow_up_message: 'Old draft' } },
    );

    const res = await request(app)
      .post('/api/internal/followups/result')
      .set('X-Internal-Secret', SECRET)
      .send({ lead_id: leadId, status: 'processed', follow_up_message: 'New draft' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('returns 409 on a conflicting status change', async () => {
    queueFrom(
      'leads',
      { data: null },
      { data: { follow_up_status: 'failed', follow_up_message: null } },
    );

    const res = await request(app)
      .post('/api/internal/followups/result')
      .set('X-Internal-Secret', SECRET)
      .send({ lead_id: leadId, status: 'processed', follow_up_message: 'Drafted' });

    expect(res.status).toBe(409);
  });

  it('is idempotent on failed replay (200, N-2)', async () => {
    queueFrom(
      'leads',
      { data: null },
      { data: { follow_up_status: 'failed', follow_up_message: null } },
    );

    const res = await request(app)
      .post('/api/internal/followups/result')
      .set('X-Internal-Secret', SECRET)
      .send({ lead_id: leadId, status: 'failed', error_code: 'WORKFLOW_ERROR' });

    expect(res.status).toBe(200);
  });
});
