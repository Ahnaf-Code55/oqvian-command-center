# Localisation

## Supported locales

- **English** (`en`) — default for the API; interface labels in English.
- **Bangla** (`bn`) — default for the demo tenant; interface labels and
  customer-facing copy in Bangla.

The locale is stored per user (`users.locale`) and per organisation
(`organizations.default_locale`), and is part of the JWT claims via `/auth/me`.

## Currency

- **BDT (৳)** is the only currency used in reporting. Prices are never
  quoted in another currency without owner approval.
- `formatBdt()` on the frontend and the backend's numeric fields both use
  BDT. Compact form: `৳18.4L`; precise: `৳18,42,000`.

## Time

- Timezone: `Asia/Dhaka` (BST, UTC+6) by default, stored on the organisation.
- All timestamps are stored in UTC and rendered in the org timezone.

## Phone numbers

- Bangladesh mobile format: `+880 1XXX-XXXXXX`.
- The backend normalises any input (with/without country code, leading zero)
  to `+8801XXXXXXXXX` and validates against `BD_PHONE` regex.
- The frontend formats with `formatPhone()`.

## Language selector

- Available in the top bar and on `/login` and `/onboarding`.
- Switching locale re-renders all labelled UI; no hardcoded strings — every
  label comes from `lib/i18n/dictionary.ts` or the backend's locale-aware
  fields (`name_bn`, `caption_bn`).

## Content

- Marketing content supports both `caption` (English) and `caption_bn`
  (Bangla). Agents generate both; the publisher picks based on audience.
- Knowledge documents carry a `locale` field so retrieval can prefer the
  customer's language.
- Voice agents select Bangla/English TTS voice IDs from settings
  (`VOICE_AI_VOICE_ID_BN` / `_EN`).

## No hardcoded strings

- All user-facing copy lives in the dictionary or in seeded data.
- Date, number and currency formatting go through `formatDate`, `formatNumber`,
  `formatBdt` — never inline `toLocaleString`.
