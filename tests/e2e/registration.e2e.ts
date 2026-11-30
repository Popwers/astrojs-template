import { expect } from 'e2e';
import type { Screen } from 'e2e';

import { test } from './fixtures';

const PASSWORD = 'Nouveau-2026!';
const CONFIRMATION_SENT = 'A confirmation email has been sent to your email address.';
/** The register page links to `/terms`, a placeholder route the template has no page for. */
const PLACEHOLDER_TERMS_PREFETCH = /^(?:status 404|resource failed): \S+\/terms /;

test('registering reaches the confirmation page and a new mail can be requested', async ({
	app,
	screen,
	browser,
	allowedPageErrors,
}) => {
	allowedPageErrors.push(PLACEHOLDER_TERMS_PREFETCH);
	await app.open('/register');
	await screen.getByLabel('Adresse mail').fill('nouveau@example.com');
	await screen.getByLabel('Mot de passe').fill(PASSWORD);
	await screen.getByLabel('Confirmer votre mot de passe').fill(PASSWORD);
	await screen.getByRole('button', 'S’inscrire').tap();

	await expect(browser).toHaveURL('/register/mail-confirmation');
	await screen.getByRole('button', 'Renvoyer un mail').tap();
	await expect(screen.getByText(CONFIRMATION_SENT)).toBeVisible();
});

test('lost password reaches the waiting page and a new mail can be requested', async ({
	app,
	screen,
	browser,
}) => {
	await app.open('/lost-password');
	await screen.getByLabel('Adresse mail').fill('jean.dupont@example.com');
	await screen.getByRole('button', 'Réinitialiser mon mot de passe').tap();

	await expect(browser).toHaveURL('/lost-password/wait-mail');
	await screen.getByRole('button', 'Renvoyer un mail').tap();
	await expect(screen.getByText(CONFIRMATION_SENT)).toBeVisible();
});

test('a reset link signs the visitor in on the dashboard', async ({ app, screen, browser }) => {
	await app.open('/lost-password/reset?code=stub-code');
	await fillResetPassword(screen);
	await screen.getByRole('button', 'Changer mon mot de passe').tap();

	await expect(browser).toHaveURL('/dashboard');
});

async function fillResetPassword(screen: Screen) {
	await screen.getByLabel('Nouveau mot de passe').fill(PASSWORD);
	await screen.getByLabel('Confirmer votre mot de passe').fill(PASSWORD);
}
