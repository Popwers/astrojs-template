/**
 * Stand-ins for Cloudflare Turnstile, so the golden paths never reach `challenges.cloudflare.com`:
 * a run offline or behind a slow link would otherwise fail on the widget script or on siteverify.
 * `fixtures.ts` serves the widget half to every page; `siteverify-stub.ts` (preloaded by `serve.sh`) is the
 * server half. The token the widget writes is the only response siteverify accepts.
 */
const TURNSTILE_API_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js**';
const TURNSTILE_STAND_IN_TOKEN = 'e2e-turnstile-token';

/** What `api.js?render=explicit` defines: `render` writes the token input and passes the challenge. */
const TURNSTILE_STAND_IN_SCRIPT = `
window.turnstile = {
	render(container, options) {
		const input = document.createElement('input');
		input.type = 'hidden';
		input.name = 'cf-turnstile-response';
		input.value = ${JSON.stringify(TURNSTILE_STAND_IN_TOKEN)};
		container.append(input);
		setTimeout(() => options.callback(input.value), 0);
		return 'e2e-turnstile-widget';
	},
	reset() {},
	remove() {},
};
`;

export { TURNSTILE_API_URL, TURNSTILE_STAND_IN_SCRIPT, TURNSTILE_STAND_IN_TOKEN };
