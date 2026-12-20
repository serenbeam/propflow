import { config } from '../config.js';

// D-25: explicit whitelist — never use object spread. Phone & email are
// intentionally excluded from the n8n payload.
export function buildPayload({ lead, campaign, callbackUrl }) {
  return {
    lead_id: lead.id,
    lead_name: lead.name,
    lead_message: lead.message ?? '',
    property_name: campaign.property_name,
    location: campaign.location,
    price: String(campaign.price),
    currency: campaign.currency,
    callback_url: callbackUrl,
  };
}

// D-12 classification: 2xx → accepted (pending); >=400 → failed;
// timeout/network/3xx → pending. No retry/queue.
export async function notifyN8n(payload) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.n8nWebhookTimeoutMs);

  try {
    const res = await fetch(config.n8nWebhookUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (res.status >= 200 && res.status < 300) {
      return { status: 'pending' };
    }
    if (res.status >= 400) {
      return { status: 'failed' };
    }
    return { status: 'pending' }; // 3xx
  } catch {
    // timeout or network error → pending (log without PII is handled upstream).
    return { status: 'pending' };
  } finally {
    clearTimeout(timeout);
  }
}
