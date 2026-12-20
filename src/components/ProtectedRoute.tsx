import { useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { getSession, isAdmin } from '../lib/auth';
import { supabaseClient } from '../lib/supabaseClient';

export function ProtectedRoute() {
  const [state, setState] = useState<'loading' | 'authed' | 'unauthed'>('loading');

  useEffect(() => {
    let active = true;

    async function check() {
      const session = await getSession();
      if (!active) {
        return;
      }
      setState(session && isAdmin(session.user) ? 'authed' : 'unauthed');
    }

    check();

    const { data: sub } = supabaseClient.auth.onAuthStateChange(() => {
      void check();
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  if (state === 'loading') {
    return <div className="p-6 text-gray-500">Loading…</div>;
  }
  if (state === 'unauthed') {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}
