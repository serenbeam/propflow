import { config } from '../config.js';
import { AppError } from '../middleware/errorHandler.js';

// Exact system prompt from docs/integrations.md §1.
const SYSTEM_PROMPT =
  "You are a professional real-estate copywriter. Write marketing copy in English using only the provided property facts. Output exactly three sections labeled 'Description', 'Marketing Caption', 'Hashtags'. Do not invent specifications, prices, or facilities that are not provided. Tone: professional.";

const AI_TIMEOUT_MS = 30000;

export async function generateCaption({ campaign, keyInformation }) {
  const lines = [
    `Property: ${campaign.property_name}`,
    `Description: ${campaign.property_description}`,
    `Price: ${campaign.price} ${campaign.currency}`,
    `Location: ${campaign.location}`,
  ];
  if (keyInformation) {
    lines.push(`Key information: ${keyInformation}`);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

  try {
    const res = await fetch(`${config.aiBaseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${config.aiApiKey}`,
      },
      body: JSON.stringify({
        model: config.aiModel,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: lines.join('\n') },
        ],
        temperature: 0.7,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new AppError(502, 'AI_GENERATION_FAILED', 'AI caption generation failed');
    }

    const json = await res.json();
    const caption = json?.choices?.[0]?.message?.content;
    if (!caption || typeof caption !== 'string') {
      throw new AppError(502, 'AI_GENERATION_FAILED', 'AI caption generation failed');
    }
    return caption;
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError(502, 'AI_GENERATION_FAILED', 'AI caption generation failed');
  } finally {
    clearTimeout(timeout);
  }
}
