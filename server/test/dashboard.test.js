import { vi, describe, it, expect, beforeEach } from 'vitest';
import { resetSupabaseMock, queueFrom, mockAdminUser } from './helpers.js';

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => globalThis.__supabaseMock.client,
}));

import request from 'supertest';
import { app } from '../src/app.js';

const campaignId = '11111111-1111-4111-8111-111111111111';
const leadId = '22222222-2222-4222-8222-222222222222';

beforeEach(() => {
  resetSupabaseMock();
  mockAdminUser();
});

describe('Dashboard API (admin)', () => {
  it('returns summary counts and recent_leads[5]', async () => {
    // Order of from() calls: leads(count total), campaigns(count active),
    // leads(count processed), leads(count pending), leads(recent), campaigns(names).
    queueFrom(
      'leads',
      { count: 10 },
      { count: 4 },
      { count: 6 },
      {
        data: [
          {
            id: leadId,
            campaign_id: campaignId,
            name: 'John Doe',
            email: null,
            phone: '6281234567890',
            message: null,
            follow_up_status: 'pending',
            follow_up_message: null,
            created_at: '2026-12-18T00:00:00.000Z',
          },
        ],
      },
    );
    queueFrom(
      'campaigns',
      { count: 3 },
      { data: [{ id: campaignId, name: 'Lakeview House' }] },
    );

    const res = await request(app)
      .get('/api/dashboard')
      .set('Authorization', 'Bearer admin.token');

    expect(res.status).toBe(200);
    expect(res.body.data.total_leads).toBe(10);
    expect(res.body.data.active_campaigns).toBe(3);
    expect(res.body.data.processed_leads).toBe(4);
    expect(res.body.data.pending_leads).toBe(6);
    expect(res.body.data.recent_leads).toHaveLength(1);
    expect(res.body.data.recent_leads[0].campaign_name).toBe('Lakeview House');
  });
});
