import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '..');

const isTest =
  process.env.NODE_ENV === 'test' || process.env.VITEST === 'true';
const envFile = isTest ? '.env.test' : '.env';
dotenv.config({ path: path.join(serverRoot, envFile) });

function required(name) {
  const value = process.env[name];
  if (value === undefined || value === '') {
    if (isTest) {
      return '';
    }
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const config = {
  supabaseUrl: process.env.SUPABASE_URL ?? 'http://127.0.0.1:54521',
  supabaseServiceRoleKey: required('SUPABASE_SERVICE_ROLE_KEY'),
  aiBaseUrl: process.env.AI_BASE_URL ?? 'https://api.deepseek.com/v1',
  aiModel: process.env.AI_MODEL ?? 'deepseek-chat',
  aiApiKey: required('AI_API_KEY'),
  n8nWebhookUrl:
    process.env.N8N_WEBHOOK_URL ??
    'http://localhost:5679/webhook/lead-followup',
  n8nWebhookTimeoutMs: Number(process.env.N8N_WEBHOOK_TIMEOUT_MS ?? 5000),
  n8nSharedSecret: required('N8N_SHARED_SECRET'),
  internalCallbackUrl:
    process.env.INTERNAL_CALLBACK_URL ??
    'http://host.docker.internal:3001/api/internal/followups/result',
  port: Number(process.env.PORT ?? 3001),
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
};

export function createAdminClient() {
  return createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
