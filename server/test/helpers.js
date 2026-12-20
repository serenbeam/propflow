import { vi } from 'vitest';

// ---------------------------------------------------------------------------
// Supabase mock (no third-party runtime dependency; tests run without a live
// Supabase). Install via `vi.mock('@supabase/supabase-js', ...)` in each test
// file that imports the app. The mock instance lives on globalThis so the
// lazily-executed factory can reach it without hoisting issues.
// ---------------------------------------------------------------------------

export function createSupabaseMock() {
  const queues = new Map();
  const auth = { getUser: vi.fn() };

  function nextResponse(table) {
    const q = queues.get(table);
    if (!q || q.length === 0) {
      return { data: null, error: null, count: null };
    }
    if (q.length === 1) {
      return q[0];
    }
    return q.shift();
  }

  function makeBuilder(table) {
    const { data, error, count } = nextResponse(table);

    const builder = {
      select: () => builder,
      insert: () => builder,
      update: () => builder,
      delete: () => builder,
      eq: () => builder,
      neq: () => builder,
      gt: () => builder,
      gte: () => builder,
      lt: () => builder,
      lte: () => builder,
      in: () => builder,
      is: () => builder,
      ilike: () => builder,
      order: () => builder,
      limit: () => builder,
      range: () => builder,
      single: async () => ({ data, error, count }),
      maybeSingle: async () => ({ data, error, count }),
      then: (onFulfilled, onRejected) =>
        Promise.resolve({ data, error, count }).then(onFulfilled, onRejected),
    };

    return builder;
  }

  return {
    client: { from: (table) => makeBuilder(table), auth },
    auth,
    queue(table, ...responses) {
      queues.set(
        table,
        responses.map((r) => ({
          data: r.data,
          error: r.error ?? null,
          count: r.count ?? null,
        })),
      );
    },
    reset() {
      queues.clear();
      auth.getUser.mockReset();
    },
  };
}

const mock = createSupabaseMock();
globalThis.__supabaseMock = mock;

export function resetSupabaseMock() {
  mock.reset();
}

export function queueFrom(table, ...responses) {
  mock.queue(table, ...responses);
}

export function authMock() {
  return mock.auth;
}

export function mockAdminUser() {
  authMock().getUser.mockResolvedValue({
    data: { user: { id: 'user-admin', app_metadata: { role: 'admin' } } },
    error: null,
  });
}

export function mockNonAdminUser() {
  authMock().getUser.mockResolvedValue({
    data: { user: { id: 'user-member', app_metadata: { role: 'member' } } },
    error: null,
  });
}

export function mockInvalidToken() {
  authMock().getUser.mockResolvedValue({
    data: { user: null },
    error: { message: 'invalid token' },
  });
}

export function mockAuthRejection() {
  authMock().getUser.mockRejectedValue(new Error('network'));
}
