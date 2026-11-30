// The app port and the Strapi stub port can be overridden so several runs can share one host.
const APP_PORT = Number(process.env.E2E_APP_PORT ?? 44321);
const STRAPI_STUB_PORT = Number(process.env.E2E_STRAPI_STUB_PORT ?? 41337);

const BASE_URL = `http://localhost:${APP_PORT}`;

/** Cloudflare's published test keys: https://developers.cloudflare.com/turnstile/troubleshooting/testing/ */
const TURNSTILE_SITE_KEY = '1x00000000000000000000AA';
const TURNSTILE_PASS_SECRET_KEY = '1x0000000000000000000000000000000AA';

export { APP_PORT, BASE_URL, STRAPI_STUB_PORT, TURNSTILE_PASS_SECRET_KEY, TURNSTILE_SITE_KEY };
