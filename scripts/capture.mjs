import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const BASE = 'http://127.0.0.1:5173';
const OUT = 'docs/screenshots';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const EMPLOYEE_ID = 'demo-person-0001';

await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: EDGE,
  headless: true,
});

async function settle(page, selector, timeout = 12000) {
  await page.waitForSelector(selector, { timeout });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.waitForTimeout(650);
}

async function shot(page, name, options = {}) {
  await page.screenshot({
    path: `${OUT}/${name}.jpg`,
    type: 'jpeg',
    quality: 86,
    fullPage: false,
    animations: 'disabled',
    ...options,
  });
  console.log(`saved ${name}`);
}

const desktop = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
});
await desktop.addInitScript((id) => {
  localStorage.setItem('elka-teplyh-slov-employee', id);
}, EMPLOYEE_ID);
const page = await desktop.newPage();

await page.goto(`${BASE}/#/`, { waitUntil: 'domcontentloaded' });
await settle(page, '.hero');
await shot(page, 'home-desktop', { fullPage: true });

await page.getByRole('button', { name: 'Сказать спасибо' }).first().click();
await page.waitForSelector('dialog[open]');
const giveDialog = page.getByRole('dialog');
await giveDialog
  .getByRole('button', { name: /Марина Лебедева/ })
  .first()
  .click();
await giveDialog
  .getByRole('textbox', { name: 'За что спасибо?' })
  .fill(
    'Спасибо за поддержку и терпение — с тобой даже сложные задачи становятся понятнее.',
  );
await giveDialog.getByRole('button', { name: 'Поддержка' }).click();
await shot(page, 'give-modal-desktop');
await giveDialog.getByRole('button', { name: 'Закрыть' }).click();

await page.goto(`${BASE}/#/people`, { waitUntil: 'domcontentloaded' });
await settle(page, '.people-grid');
await shot(page, 'people-desktop', { fullPage: true });

await page.goto(`${BASE}/#/wall`, { waitUntil: 'domcontentloaded' });
await settle(page, '.wall-grid');
await shot(page, 'wall-desktop', { fullPage: true });

await page.goto(`${BASE}/#/profile/demo-person-0003`, { waitUntil: 'domcontentloaded' });
await settle(page, '.profile-hero');
await shot(page, 'profile-desktop', { fullPage: true });

await page.goto(`${BASE}/#/rating`, { waitUntil: 'domcontentloaded' });
await settle(page, '.rating-locked');
await shot(page, 'rating-locked-desktop', { fullPage: true });

await page.goto(`${BASE}/#/admin`, { waitUntil: 'domcontentloaded' });
await settle(page, '.admin-login__card');
await shot(page, 'admin-login-desktop');
await page.locator('#admin-password').fill('admin');
await page.getByRole('button', { name: 'Войти' }).click();
await settle(page, '.admin-layout');
await shot(page, 'admin-overview-desktop', { fullPage: true });

await page.locator('.admin-nav__item', { hasText: 'Сотрудники' }).click();
await settle(page, '.admin-table');
await shot(page, 'admin-employees-desktop', { fullPage: true });

await page.locator('.admin-nav__item', { hasText: 'Благодарности' }).click();
await settle(page, '.admin-table');
await shot(page, 'admin-thanks-desktop', { fullPage: true });

await page.locator('.admin-nav__item', { hasText: 'Настройки' }).click();
await settle(page, '.admin-settings-grid');
await shot(page, 'admin-settings-desktop', { fullPage: true });

await page.locator('.admin-nav__item', { hasText: 'Обзор' }).click();
await settle(page, '.finale-banner');
await page
  .locator('.finale-banner')
  .getByRole('button', { name: 'Зажечь ёлку' })
  .click();
await page
  .getByRole('dialog')
  .getByRole('button', { name: 'Зажечь ёлку' })
  .click();
await page.waitForSelector('.finale-banner__title', { timeout: 10000 });
await page.waitForTimeout(800);

await page.goto(`${BASE}/#/`, { waitUntil: 'domcontentloaded' });
await settle(page, '.finale-message');
await page.waitForTimeout(1400);
await shot(page, 'home-finale-desktop', { fullPage: true });

await page.goto(`${BASE}/#/rating`, { waitUntil: 'domcontentloaded' });
await settle(page, '.rating-table');
await shot(page, 'rating-finale-desktop', { fullPage: true });

await desktop.close();

const welcomeContext = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
});
const welcomePage = await welcomeContext.newPage();
await welcomePage.goto(`${BASE}/#/`, { waitUntil: 'domcontentloaded' });
await settle(welcomePage, '.welcome__picker');
await shot(welcomePage, 'welcome-desktop', { fullPage: true });
await welcomeContext.close();

const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
await mobile.addInitScript((id) => {
  localStorage.setItem('elka-teplyh-slov-employee', id);
}, EMPLOYEE_ID);
const mobilePage = await mobile.newPage();
await mobilePage.goto(`${BASE}/#/`, { waitUntil: 'domcontentloaded' });
await settle(mobilePage, '.hero');
await shot(mobilePage, 'home-mobile');

await mobilePage.goto(`${BASE}/#/wall`, { waitUntil: 'domcontentloaded' });
await settle(mobilePage, '.wall-grid');
await shot(mobilePage, 'wall-mobile');
await mobile.close();

const mobileWelcome = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
const mobileWelcomePage = await mobileWelcome.newPage();
await mobileWelcomePage.goto(`${BASE}/#/`, { waitUntil: 'domcontentloaded' });
await settle(mobileWelcomePage, '.welcome__picker');
await shot(mobileWelcomePage, 'welcome-mobile', { fullPage: true });
await mobileWelcome.close();

await browser.close();
console.log('done');
