# Integrations — PropFlow

> **Status dokumen:** RESMI (bagian dari 11 dokumen).
> **Peran:** Source of Truth untuk kontrak webhook/callback dan integrasi AI (DeepSeek) + n8n. `docs/api.md` merujuk ke sini.
> **Catatan:** Integrasi backend dan n8n untuk MVP lokal telah diimplementasikan. Integrasi AI DeepSeek nyata masih menunggu penyelesaian E-05. Status verifikasi terkini merujuk `README.md` §8 dan `docs/project-tracking/TRACKER_ITEM.md`.

---

## 1. AI — DeepSeek (D-01)

- Endpoint: `POST https://api.deepseek.com/v1/chat/completions`
- Model: `deepseek-chat`
- Key: `AI_API_KEY` di `server/.env` (tidak pernah di `VITE_*`).

### System prompt (teks persis)

```text
You are a professional real-estate copywriter. Write marketing copy in English using only the provided property facts. Output exactly three sections labeled 'Description', 'Marketing Caption', 'Hashtags'. Do not invent specifications, prices, or facilities that are not provided. Tone: professional.
```

### Aturan
- Output English, 3 bagian: `Description` / `Marketing Caption` / `Hashtags`.
- `key_information` **tidak disimpan**.
- Timeout 30 detik.
- Gagal → `502 { error: { code: "AI_GENERATION_FAILED" } }`.
- **Data lead tidak pernah masuk prompt.**

---

## 2. Webhook Express → n8n (D-25 CONFIRMED)

### Trigger
- Hanya setelah insert lead sukses.

### Payload whitelist eksplisit (`n8nService.buildPayload()`, TANPA spread objek)

| Field | Termasuk |
| --- | --- |
| `lead_id` | ✅ |
| `lead_name` | ✅ |
| `lead_message` | ✅ |
| `property_name` | ✅ |
| `location` | ✅ |
| `price` (string) | ✅ |
| `currency` | ✅ |
| `callback_url` | ✅ |

### Dikecualikan (TIDAK dikirim)
`phone, phone_normalized, email, property_description, generated_caption, campaign_id, campaign.name, follow_up_status, created_at`.

- Test memastikan **phone & email tidak ada** di body.

### Timeout & klasifikasi (D-12)
- Timeout `N8N_WEBHOOK_TIMEOUT_MS` (default 5000).
- **Tanpa retry/queue**; dituntaskan sebelum respons publik (maks delay = timeout); kegagalan **tidak membatalkan lead**.
- Klasifikasi:
  - `2xx` → accepted (status `pending`)
  - `≥400` → `failed`
  - timeout/network/`3xx` → `pending` (log tanpa PII)

---

## 3. Callback n8n → Express (D-13)

### Endpoint & auth
- `POST /api/internal/followups/result`
- Header `X-Internal-Secret` — timing-safe SHA-256 digest.

### Body
| Field | Aturan |
| --- | --- |
| `lead_id` | uuid |
| `status` | `processed` \| `failed` |
| `follow_up_message` | 1–4000, **wajib bila `processed`** |
| `error_code` | ≤100, opsional |

### State machine

| State awal | Input | Hasil |
| --- | --- | --- |
| pending | processed | 200 (simpan message, status `processed`) |
| pending | failed | 200 (status `failed`) |
| terminal | status sama (processed) + pesan sama | 200 idempoten |
| terminal | status sama (processed) + pesan berbeda | 409 |
| terminal | status berbeda | 409 |
| failed | replay status sama | 200 idempoten (`error_code` informatif) [N-2] |

### Idempotensi
- `UPDATE ... WHERE follow_up_status = 'pending'`; jika 0 baris → baca state saat ini untuk menentukan respons (200 idempoten / 409).
- **Tidak ada sweeper/timeout job**; lead tanpa callback tetap `pending` (retry manual = PF-101).

---

## 4. Workflow n8n (A-04)

- **1 template statis**, tanpa AI di dalam n8n, tanpa pengiriman pesan.
- Alur: Webhook (respond immediately) → draft dari template (field §2) → callback `processed` + message; error branch → callback `failed` + `error_code: WORKFLOW_ERROR`.
- Secret callback: credential n8n terenkripsi bertipe Header Auth (nama credential `propflow-internal`, header `X-Internal-Secret`), diimpor via CLI; secret tidak disimpan di env container — lihat `README.md` §5.
- Callback URL: `callback_url` dari payload = `INTERNAL_CALLBACK_URL` (default `http://host.docker.internal:3001/api/internal/followups/result`).
  - `host.docker.internal` = Docker Desktop (Windows/Mac); Linux butuh `--add-host`.
