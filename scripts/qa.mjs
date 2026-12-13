import { chromium } from 'playwright-core';

const BASE = 'http://127.0.0.1:5173';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const EMPLOYEE_ID = 'demo-person-0001';
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC',
  'base64',
);

function check(condition, message) {
  if (!condition) throw new Error(`FAIL: ${message}`);
}

const browser = await chromium.launch({ executablePath: EDGE, headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await context.addInitScript((id) => {
  localStorage.setItem('elka-teplyh-slov-employee', id);
}, EMPLOYEE_ID);
const page = await context.newPage();
const errors = [];
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text());
});
page.on('pageerror', (error) => errors.push(String(error)));

async function goto(hash) {
  await page.goto(`${BASE}/#${hash}`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(700);
}

async function waitToast(text) {
  await page
    .locator('.toast__message', { hasText: text })
    .first()
    .waitFor({ timeout: 6000 });
}

async function closeDialog() {
  await page.locator('dialog[open]').waitFor({ state: 'detached', timeout: 6000 });
}

console.log('1. Home loads');
await goto('/');
await page.waitForSelector('.hero');
check(await page.locator('.tree-ornament').count() > 0, 'tree ornaments render');

console.log('2. Snow globe');
await page.locator('.snow-globe').click();
await page.waitForTimeout(800);
const prediction = await page.locator('.snow-globe__note-text').textContent();
check(Boolean(prediction && prediction.length > 5), 'snow globe shows prediction');

console.log('3. Give thanks from home');
await page.getByRole('button', { name: 'Сказать спасибо' }).first().click();
await page.waitForSelector('dialog[open]');
const giveDialog = page.getByRole('dialog');
await giveDialog.getByRole('button', { name: /Марина Лебедева/ }).first().click();
await giveDialog
  .getByRole('textbox', { name: 'За что спасибо?' })
  .fill('Спасибо за тестовую поддержку и терпение.');
await giveDialog.getByRole('button', { name: 'Настроение' }).click();
await giveDialog.getByRole('button', { name: 'Отправить спасибо' }).click();
await page.getByRole('heading', { name: 'Ещё один огонёк!' }).waitFor();
await giveDialog.getByRole('button', { name: 'Вернуться на ёлку' }).click();
await closeDialog();
await page.waitForTimeout(500);
check(
  (await page.locator('.snowbank').textContent()).includes('6'),
  'remaining snowflakes decreased to 6',
);

console.log('4. Wall: filter, search, load more; new card visible');
await goto('/wall');
await page.waitForSelector('.wall-grid');
check((await page.locator('.wall-grid .thanks-card').count()) === 24, 'wall first page = 24');
await page.getByRole('button', { name: 'Показать ещё' }).click();
await page.waitForTimeout(700);
check((await page.locator('.wall-grid .thanks-card').count()) === 48, 'wall second page = 48');
await page.locator('.wall-categories .wall-cat').first().click();
await page.waitForTimeout(700);
check((await page.locator('.wall-grid .thanks-card').count()) === 12, 'wall category help = 12');
await page.getByRole('button', { name: 'Все', exact: true }).click();
await page.waitForTimeout(700);
const search = page.getByRole('searchbox', { name: 'Поиск по стене' });
await search.fill('тестовую поддержку');
await page.waitForTimeout(800);
check(
  (await page.locator('.wall-grid .thanks-card').count()) === 1,
  'wall search finds the new thanks',
);

console.log('5. People filter');
await goto('/people');
await page.waitForSelector('.people-grid');
const allCards = await page.locator('.people-grid .employee-card').count();
await page.getByRole('button', { name: /Кому я ещё не говорил/ }).click();
await page.waitForTimeout(400);
const notThanked = await page.locator('.people-grid .employee-card').count();
check(notThanked < allCards, 'not-thanked filter reduces the list');

console.log('6. Profile edit');
await goto('/profile/demo-person-0001');
await page.waitForSelector('.profile-hero');
await page.getByRole('button', { name: 'Редактировать профиль' }).click();
const editDialog = page.getByRole('dialog');
await editDialog.locator('#profile-position').fill('HR-директор и хранитель тепла');
await editDialog.locator('#profile-about').fill('Люблю людей и тёплые слова.');
await editDialog.getByRole('button', { name: 'Сохранить' }).click();
await closeDialog();
await waitToast('Профиль обновлён.');
check(
  (await page.locator('.profile-hero__position').textContent()).includes('хранитель тепла'),
  'profile position updated',
);

console.log('7. Admin login and add employee with photo');
await goto('/admin');
await page.waitForSelector('.admin-login__card');
await page.locator('#admin-password').fill('admin');
await page.getByRole('button', { name: 'Войти' }).click();
await page.waitForSelector('.admin-layout');
check(await page.locator('.admin-sidebar').isVisible(), 'admin sidebar visible');

await page.locator('.admin-nav__item', { hasText: 'Сотрудники' }).click();
await page.waitForSelector('.admin-table');
await page.getByRole('button', { name: 'Добавить', exact: true }).click();
const employeeDialog = page.getByRole('dialog');
await employeeDialog.locator('#admin-full-name').fill('Тестовый Коллега');
await employeeDialog.locator('#admin-position').fill('Тестировщик');
await employeeDialog.locator('#admin-about').fill('Проверяю, что всё работает.');
await employeeDialog.locator('input.admin-file-input').setInputFiles({
  name: 'photo.png',
  mimeType: 'image/png',
  buffer: PNG,
});
await employeeDialog.getByRole('button', { name: 'Добавить', exact: true }).click();
await closeDialog();
await page.waitForTimeout(700);
const testRow = page.locator('.admin-table tbody tr', { hasText: 'Тестовый Коллега' });
check((await testRow.count()) === 1, 'new employee appears in the table');
check((await testRow.locator('img').count()) > 0, 'new employee photo uploaded');

console.log('8. Admin edit employee');
await testRow.getByRole('button', { name: /Редактировать/ }).click();
const editEmployeeDialog = page.getByRole('dialog');
await editEmployeeDialog.locator('#admin-position').fill('Старший тестировщик');
await editEmployeeDialog.getByRole('button', { name: 'Сохранить' }).click();
await closeDialog();
await page.waitForTimeout(700);
check(
  (await page.locator('.admin-table tbody tr', { hasText: 'Тестовый Коллега' }).textContent()).includes(
    'Старший тестировщик',
  ),
  'employee position updated',
);

console.log('9. Admin import employees');
await page.getByRole('button', { name: 'Импорт' }).click();
const importDialog = page.getByRole('dialog');
await importDialog
  .locator('#bulk-import')
  .fill('Импортный Один;Аналитик;Первый\nИмпортный Два;Дизайнер;Второй');
await importDialog.getByRole('button', { name: 'Импортировать 2' }).click();
await closeDialog();
await waitToast('Добавлено 2');
await page.waitForTimeout(700);
check(
  (await page.locator('.admin-table tbody tr', { hasText: 'Импортный Один' }).count()) === 1,
  'imported employee appears',
);

console.log('10. Admin hide and show thanks');
await page.locator('.admin-nav__item', { hasText: 'Благодарности' }).click();
await page.waitForSelector('.admin-table');
const firstThanksRow = page.locator('.admin-table tbody tr').first();
await firstThanksRow.getByRole('button', { name: 'Скрыть благодарность' }).click();
await waitToast('Благодарность скрыта.');
await page.waitForTimeout(700);
check(
  (await page.locator('.admin-table tbody tr').first().textContent()).includes('скрыто'),
  'thanks hidden badge appears',
);
await page.locator('.admin-table tbody tr').first().getByRole('button', { name: 'Показать благодарность' }).click();
await waitToast('Благодарность снова видна всем.');

console.log('11. Admin settings save');
await page.locator('.admin-nav__item', { hasText: 'Настройки' }).click();
await page.waitForSelector('.admin-settings-grid');
await page.locator('#settings-goal').fill('75');
await page.getByRole('button', { name: 'Сохранить настройки' }).click();
await waitToast('Настройки сохранены.');
await page.locator('.admin-sidebar__action', { hasText: 'На сайт' }).click();
await page.waitForSelector('.hero');
await page.waitForTimeout(700);
check(
  (await page.locator('.progress-card__max').textContent()).includes('75'),
  'site state sees the new goal 75',
);

console.log('12. Admin finale + reveal anonymous');
await page.getByRole('link', { name: 'Админка' }).last().click();
await page.waitForSelector('.admin-layout');
await page.locator('.admin-nav__item', { hasText: 'Настройки' }).click();
await page.waitForSelector('.admin-settings-grid');
const revealLabel = page.locator('.switch', {
  hasText: 'Раскрыть тайных отправителей в финале',
});
await revealLabel.click();
check(
  await revealLabel.locator('input').isChecked(),
  'reveal anonymous switch is on',
);
await page.getByRole('button', { name: 'Сохранить настройки' }).click();
await waitToast('Настройки сохранены.');
await page.locator('.admin-nav__item', { hasText: 'Обзор' }).click();
await page.waitForSelector('.finale-banner');
await page
  .locator('.finale-banner')
  .getByRole('button', { name: 'Зажечь ёлку' })
  .click();
await page.getByRole('dialog').getByRole('button', { name: 'Зажечь ёлку' }).click();
await page.waitForTimeout(900);
check(
  (await page.locator('.finale-banner__title').textContent()).includes('Ёлка зажжена'),
  'admin finale banner switched',
);

console.log('13. Finale home, rating, wall reveal');
await page.locator('.admin-sidebar__action', { hasText: 'На сайт' }).click();
await page.waitForSelector('.finale-message');
await page.waitForTimeout(500);
check((await page.locator('.podium__winner').count()) >= 3, 'finale podium has winners');
await page.waitForTimeout(1200);
await goto('/rating');
await page.waitForSelector('.rating-table');
check((await page.locator('.rating-row').count()) === 19, 'rating has 19 rows after test additions');
check((await page.locator('.rating-row--1').count()) > 0, 'rating highlights first place');
await goto('/wall');
await page.waitForSelector('.wall-grid');
check((await page.locator('.thanks-card__reveal').count()) > 0, 'anonymous senders revealed at finale');

console.log('14. Reset demo');
await page.goto(`${BASE}/#/admin`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(600);
if (await page.locator('.admin-login__card').count()) {
  await page.locator('#admin-password').fill('admin');
  await page.getByRole('button', { name: 'Войти' }).click();
  await page.waitForSelector('.admin-layout');
}
await page.locator('.admin-nav__item', { hasText: 'Настройки' }).click();
await page.waitForSelector('.admin-settings-grid');
await page.getByRole('button', { name: 'Сбросить демо-данные' }).click();
await page.getByRole('dialog').getByRole('button', { name: 'Сбросить', exact: true }).click();
await waitToast('Демо-данные сброшены.');
await page.waitForTimeout(700);
await page.locator('.admin-sidebar__action', { hasText: 'На сайт' }).click();
await page.waitForSelector('.hero');
await page.waitForTimeout(700);
check(
  (await page.locator('.progress-card__max').textContent()).includes('70'),
  'demo reset restores goal 70',
);
check((await page.locator('.finale-message').count()) === 0, 'demo reset returns active mode');

console.log('15. Console errors');
check(errors.length === 0, `console errors: ${errors.join('\n')}`);

console.log('ALL UI TESTS PASSED');
await browser.close();
