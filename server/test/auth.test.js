import { vi, describe, it, expect, beforeEach } from 'vitest';
import {
  resetSupabaseMock,
  queueFrom,
  mockAdminUser,
  mockNonAdminUser,
  mockInvalidToken,
  mockAuthRejection,
} from './helpers.js';

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => globalThis.__supabaseMock.client,
}));

import request from 'supertest';
import { app } from '../src/app.js';

beforeEach(() => {
  resetSupabaseMock();
});

describe('admin auth middleware (D-05)', () => {
  it('returns 401 when Authorization header is missing', async () => {
    const res = await request(app).get('/api/campaigns');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns 401 for a malformed/invalid token', async () => {
    mockInvalidToken();
    const res = await request(app)
      .get('/api/campaigns')
      .set('Authorization', 'Bearer broken.token');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns 401 when token verification rejects', async () => {
    mockAuthRejection();
    const res = await request(app)
      .get('/api/campaigns')
      .set('Authorization', 'Bearer anything');
    expect(res.status).toBe(401);
  });

  it('returns 403 for a non-admin token', async () => {
    mockNonAdminUser();
    const res = await request(app)
      .get('/api/campaigns')
      .set('Authorization', 'Bearer member.token');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('allows an admin token through', async () => {
    mockAdminUser();
    queueFrom('campaigns', { data: [] });
    const res = await request(app)
      .get('/api/campaigns')
      .set('Authorization', 'Bearer admin.token');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });
});
