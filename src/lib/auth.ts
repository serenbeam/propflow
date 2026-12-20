import { supabaseClient } from './supabaseClient';

export async function signIn(email: string, password: string) {
  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email,
    password,
  });
  if (error) {
    throw error;
  }
  return data;
}

export async function signOut() {
  await supabaseClient.auth.signOut();
}

export async function getSession() {
  const { data } = await supabaseClient.auth.getSession();
  return data.session;
}

// D-05: admin is determined by app_metadata.role on the verified user.
export function isAdmin(user: unknown): boolean {
  if (!user || typeof user !== 'object') {
    return false;
  }
  const appMetadata = (user as { app_metadata?: unknown }).app_metadata;
  if (!appMetadata || typeof appMetadata !== 'object') {
    return false;
  }
  return (appMetadata as { role?: unknown }).role === 'admin';
}
