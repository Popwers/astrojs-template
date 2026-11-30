/**
 * Bun preload of the app under test (`serve.sh`): answers Turnstile's siteverify call itself and leaves every
 * other `fetch` alone. It passes only the stand-in widget's token with Cloudflare's always-pass secret, so the
 * golden paths still prove the form posts the token and the server sends it with its secret.
 */
import { TURNSTILE_PASS_SECRET_KEY } from './servers';
import { TURNSTILE_STAND_IN_TOKEN } from './turnstile';

const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

const realFetch = globalThis.fetch;

const urlOf = (input: Parameters<typeof fetch>[0]): string =>
	input instanceof Request ? input.url : String(input);

async function standInFetch(...[input, init]: Parameters<typeof fetch>): Promise<Response> {
	if (urlOf(input) !== SITEVERIFY_URL) {
		return realFetch(input, init);
	}
	const form = init?.body instanceof URLSearchParams ? init.body : new URLSearchParams();
	const passes =
		form.get('secret') === TURNSTILE_PASS_SECRET_KEY && form.get('response') === TURNSTILE_STAND_IN_TOKEN;
	return Response.json(
		passes ? { success: true } : { success: false, 'error-codes': ['invalid-input-response'] },
	);
}

globalThis.fetch = Object.assign(standInFetch, realFetch);
