import type { Browser } from '@e2e-dev/web';
import { expect } from 'e2e';

import { COOKIE_BANNER_DELAY_MS } from '../../src/data/userOptions';
import { test } from './fixtures';

/** The wait the tests give the banner instead of `COOKIE_BANNER_DELAY_MS`: long enough to be a delay, short enough to not slow the run. */
const BANNER_DELAY_MS = 300;

/**
 * The runner has no fake clock, so this page script shortens the one timer the banner sets
 * (`CookieBanner.astro`, exactly `COOKIE_BANNER_DELAY_MS`) before any page script runs. Call it before `app.open`.
 */
const shortenBannerDelay = (browser: Browser) =>
	browser.addInitScript(
		({ full, short }) => {
			const nativeSetTimeout = window.setTimeout.bind(window);
			const shortened = (handler: TimerHandler, delay?: number, ...args: unknown[]) =>
				nativeSetTimeout(handler, delay === full ? short : delay, ...args);
			window.setTimeout = Object.assign(shortened, nativeSetTimeout);
		},
		{ full: COOKIE_BANNER_DELAY_MS, short: BANNER_DELAY_MS },
	);

/**
 * Computed opacity of the layer `selector` names (1 once shown, 0 when hidden), read `afterMs`
 * after the call in the current document.
 */
const opacity = (browser: Browser, selector: string, afterMs = 0) =>
	browser.evaluate(
		({ target, delay }) =>
			new Promise<string>((resolve, reject) =>
				setTimeout(() => {
					const layer = document.querySelector(target);
					if (layer) resolve(getComputedStyle(layer).opacity);
					else reject(new Error(`${target} is not in the page`));
				}, delay),
			),
		{ target: selector, delay: afterMs },
	);

/** The consent store reloads the page after saving; wait for the fresh document. */
const waitForReload = async (browser: Browser, save: () => Promise<void>) => {
	const loadedAt = await browser.evaluate(() => performance.timeOrigin);
	await save();
	await expect
		.poll(() => browser.evaluate(() => performance.timeOrigin), { message: 'page reloaded' })
		.toBeGreaterThan(loadedAt);
};

test('first visit shows the banner and accepting hides it for good', async ({ app, screen, browser }) => {
	await shortenBannerDelay(browser);
	await app.open('/');
	await expect.poll(() => opacity(browser, '#cookie-banner')).toBe('1');

	await waitForReload(browser, () => screen.getByRole('button', 'Tout accepter').tap());

	expect(await opacity(browser, '#cookie-banner', BANNER_DELAY_MS * 4)).toBe('0');
});

test('customising cookies stores analytics as refused', async ({ app, screen, browser }) => {
	await shortenBannerDelay(browser);
	await app.open('/');
	await expect.poll(() => opacity(browser, '#cookie-banner')).toBe('1');
	await screen.getByRole('button', 'Personnaliser').tap();

	await expect.poll(() => opacity(browser, '#cookie-modal')).toBe('1');
	await screen.getByRole('checkbox', 'Activer', { disabled: false }).uncheck();
	await waitForReload(browser, () => screen.getByRole('button', 'Enregistrer les préférences').tap());

	expect(await opacity(browser, '#cookie-banner', BANNER_DELAY_MS * 4)).toBe('0');
	const stored = await browser.evaluate(() => localStorage.getItem('cookie-consent'));
	expect(stored).toBe('{"hasConsented":true,"preferences":{"functional":true,"analytics":false}}');
});

test('escaping the preferences dialog brings the banner back until a choice is stored', async ({
	app,
	screen,
	browser,
}) => {
	await shortenBannerDelay(browser);
	await app.open('/');
	await expect.poll(() => opacity(browser, '#cookie-banner')).toBe('1');
	await screen.getByRole('button', 'Personnaliser').tap();
	await expect.poll(() => opacity(browser, '#cookie-modal')).toBe('1');

	await browser.keyboard.press('Escape');

	await expect.poll(() => opacity(browser, '#cookie-modal')).toBe('0');
	await expect.poll(() => opacity(browser, '#cookie-banner')).toBe('1');
	expect(await browser.evaluate(() => localStorage.getItem('cookie-consent'))).toBeNull();
});
