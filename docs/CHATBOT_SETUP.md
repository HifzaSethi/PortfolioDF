# Digital Field. — AI Website Chatbot Setup Guide

This guide walks the site owner through enabling and operating the **Digital Field. AI Assistant**, including encrypted provider key storage, availability modes, and zero-redeploy provider/model switching.

---

## 1. Run the Database Schema Update

1. Open your Supabase project dashboard and go to **SQL Editor**.
2. Open [`supabase/schema.sql`](../supabase/schema.sql) from this repository and run it (the script is idempotent — safe to run on an existing project).
3. Verify under **Table Editor / Database** that these tables exist with **Row Level Security (RLS) enabled** and **no public/anon policies**:
   - `public.chat_settings` (initialized with `mode = 'off'`)
   - `public.chat_provider_configs` (stores AES-256-GCM encrypted API keys only)
   - `public.chat_knowledge`
   - `public.chat_rate_events`
   - `public.chat_usage_daily`
   - `public.chat_logs`

All browser access to these tables is denied by RLS; only the Supabase Edge Functions read and write them server-side.

---

## 2. Create Required Edge Function Secrets

Add these secrets in **Supabase Dashboard → Edge Functions → Secrets** (or via the Supabase CLI):

| Secret Name | Required? | Description |
| --- | --- | --- |
| `CHAT_KEY_ENCRYPTION_SECRET` | **Yes** | A long random secret (**at least 32 characters**). Used with HKDF + AES-256-GCM to encrypt provider API keys. Generate with `openssl rand -base64 36`. |
| `ALLOWED_ORIGINS` | **Yes** | Comma-separated exact origins allowed to call `chat` and `chat-admin` (no trailing slashes), e.g. `http://localhost:3000,https://digitalfield.co,https://www.digitalfield.co`. |
| `CHAT_IP_SALT` | Optional | Random salt string used to hash visitor IPs daily via SHA-256. If omitted, a derived salt from `CHAT_KEY_ENCRYPTION_SECRET` is used automatically. |

Via CLI:
```bash
supabase secrets set \
  CHAT_KEY_ENCRYPTION_SECRET="replace-with-a-random-32-plus-character-secret" \
  ALLOWED_ORIGINS="http://localhost:3000,https://digitalfield.co" \
  CHAT_IP_SALT="replace-with-random-salt"
```

---

## 3. Deploy Both Edge Functions

The chatbot uses two Edge Functions:
- **`chat`**: public visitor endpoint — deploy with **JWT verification OFF** (`--no-verify-jwt`). It handles CORS origin allowlisting, hashed-IP rate limits, `off` / `admin_preview` / `public` mode checks, and optional admin JWT checks during Admin Preview internally.
- **`chat-admin`**: admin configuration endpoint — deploy with **JWT verification ON** (default). Every action additionally verifies the signed-in caller against `public.is_admin()`.

### Option A: Supabase CLI
```bash
supabase functions deploy chat --no-verify-jwt
supabase functions deploy chat-admin
```

### Option B: Supabase Dashboard Editor
1. Open **Edge Functions** in your Supabase Dashboard.
2. Upload/create `chat-admin` (keep **Verify JWT with legacy secret / Enforced JWT Verification** **ON**) using the code in `supabase/functions/chat-admin/` and `supabase/functions/_shared/`.
3. Upload/create `chat` and set **Enforce JWT Verification / Verify JWT** to **OFF** so anonymous site visitors can reach `GET ?action=config` and `POST` when Public mode is active.

---

## 4. Add a Provider Key & Test Connection in `#/admin`

1. Sign in at `/#/admin` with an administrator account listed in `public.admins`.
2. Open the **AI Assistant** tab.
3. Scroll to **2. AI Providers & Encrypted Keys** and choose a provider card (e.g., Google Gemini, OpenAI, Anthropic, Mistral, DeepSeek, xAI, Groq, OpenRouter, Together AI, Perplexity, or Custom):
   - Create an API key inside that provider's dashboard and configure a monthly spending cap there.
   - Paste the key into **Add API Key** and click **Save Key**. The server encrypts it with AES-256-GCM; the input clears immediately and only `••••1234` is ever shown afterward.
4. Click **Refresh models** to fetch live chat-capable models from the provider's official `/models` endpoint, or click **Enter model ID manually** (note: Perplexity and Custom are marked **Unverified** until you enter their verified HTTPS base URL and model ID).
5. Click **Save Settings** on the provider card, then click **Test Connection** and confirm `Connected` + latency (`ms`).
6. Scroll to **3. Active Model & Fallback Routing**, pick your tested provider and model (plus an optional Fallback provider), and click **Save and Test Active**.

---

## 5. Publish Knowledge, Preview Privately, Then Go Public

1. Go to **5. Approved Business Knowledge**:
   - Click **Restore default (from site content)** if no knowledge row exists yet, review or refine the text, check the token estimate (`chars ÷ 4`), and click **Publish Knowledge**.
2. Use **8. Try It (Admin-Only Test Chat)** inside the admin tab to verify responses, tone, internal links, and refusal guardrails (e.g., pricing/client name refusal).
3. Under **1. Status & Availability Mode**, switch to **Admin Preview** and click **Save Settings**. Visit the public homepage while signed in to inspect the floating widget in Day and Night themes and on mobile/desktop.
4. When satisfied, switch mode to **Public**, confirm the prompt, and click **Save Settings**.

---

## 6. Switching Plans, Providers, or Models Later (No Redeploy Needed)

When you upgrade to a paid provider tier, change models, or adopt a new provider:
1. Open `/#/admin` → **AI Assistant** → **Providers**.
2. Paste your new key in **Replace API Key** (or add a new provider card) and click **Save Key**.
3. Click **Refresh models** → pick the new model → **Save Settings** → **Test Connection**.
4. In **3. Active Model & Fallback Routing**, update Active (and/or Fallback) and click **Save and Test Active**. Changes take effect immediately with zero code changes or redeploys.

---

## 7. Security & Cost Safety Checklist

- **Provider spending limits:** Always configure hard monthly/daily spend caps inside each AI provider's billing console.
- **Built-in quotas:** Configure **Per-Visitor / 10 min**, **Per-Visitor Daily Cap**, and **Global Daily Cap** in Section 6 of the AI Assistant tab.
- **Logging privacy:** Leave **Conversation Logging** set to **Off** unless actively debugging. If enabled (`Metadata` or `Full`), note retention days and update your site privacy policy before turning on Full logging.
- **Keep knowledge accurate:** Update and re-publish the Knowledge Editor whenever Digital Field.'s services or contact options change. Keep unverified pricing, client names, or statistics out of the knowledge text.
- **Encryption key rotation:** Rotating `CHAT_KEY_ENCRYPTION_SECRET` invalidates previously encrypted keys in `chat_provider_configs`; re-enter your active provider keys in `#/admin` immediately after changing that secret.

---

## 8. Troubleshooting

| Symptom | Likely Cause | How to Fix |
| --- | --- | --- |
| **Invalid key / Needs attention** banner | API key revoked, typoed, or provider circuit breaker tripped after 3 auth/billing failures | Open the provider card in `#/admin` → paste a valid key → **Replace Key** → **Test Connection**. |
| **Billing or quota error** | Free tier exhausted or provider billing credit reached `$0` | Check the provider dashboard balance/spend cap, top up billing or swap Active provider to a Fallback in `#/admin`. |
| **Model not found / warning badge** | Provider deprecated or renamed a model ID | Click **Refresh models** on the provider card, choose an available model, save settings, and re-test. |
| **403 Origin not permitted (CORS)** | Requesting domain isn't listed in `ALLOWED_ORIGINS` | Add the exact `https://...` or `http://localhost:3000` origin to the `ALLOWED_ORIGINS` Supabase secret (comma-separated, no trailing `/`). |
| **"Edge Functions Need Setup"** or **404** in `#/admin` | `chat` or `chat-admin` not deployed, SQL tables missing, or `CHAT_KEY_ENCRYPTION_SECRET` missing/&lt;32 chars | Run `supabase/schema.sql`, set `CHAT_KEY_ENCRYPTION_SECRET` (>= 32 chars) and `ALLOWED_ORIGINS`, and deploy both functions. |
| **Function unreachable / slow after inactivity** | Supabase free-tier project paused after 7 days of inactivity | Unpause the project in the Supabase Dashboard and retry. |
