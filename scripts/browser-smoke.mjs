import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createApplication } from '../src/server.js';
import { openDatabase } from '../src/database.js';
import { loadConfig } from '../src/config.js';

// Optional test tool, not a runtime dependency.
const { chromium } = createRequire(import.meta.url)('playwright-core');
const app = createApplication({
  db: openDatabase(),
  config: loadConfig({}),
  clock: () => new Date('2027-02-28T10:00:00Z'),
});
let browser;
try {
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ locale: 'en-GB' });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('http://127.0.0.1:' + app.server.address().port);
  await page.selectOption('#language', 'de');
  await page.click('[data-action="add"]');
  await page.fill('#person-name', 'Test Person');
  await page.fill('#person-day', '29');
  await page.selectOption('#person-month', '2');
  await page.click('#person-form [type=submit]');
  await page.waitForSelector('[data-edit]');
  assert.equal(await page.textContent('#next-date'), '28. Februar');
  assert.equal(await page.textContent('.employee-date'), '29. Februar');
  await page.reload();
  await page.click('[data-edit]');
  assert.equal(await page.inputValue('#language'), 'de');
  const [original] = app.db.listPeople();
  app.db.updatePerson(original.id, { ...original, name: 'Other editor' });
  await page.click('#person-form [type=submit]');
  await page.waitForSelector('#person-error');
  assert.match(await page.textContent('#person-error'), /Eintrag wurde/);
  await page.keyboard.press('Escape');
  await page.click('[data-edit]');
  assert.equal(await page.inputValue('#person-name'), 'Other editor');
  await page.fill('#person-name', 'Updated');
  await page.click('#person-form [type=submit]');
  await page.getByText('Updated', { exact: true }).first().waitFor();
  await page.click('[data-delete]');
  await page.click('#confirm-delete');
  await page.waitForSelector('[data-edit]', { state: 'detached' });
  const external = [];
  const origin = new URL(page.url()).origin;
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    external.push(url.origin);
    return route.abort();
  });
  await page.goto(origin + '/api');
  assert.equal(page.url(), origin + '/api/docs');
  await page.locator('.opblock').first().waitFor();
  assert.equal(await page.locator('.opblock').count(), 8);
  const create = page.locator('#operations-Employees-createEmployee');
  await create.locator('.opblock-summary').click();
  await create.locator('.try-out__btn').click();
  const response = page.waitForResponse(r => r.request().method() === 'POST');
  await create.locator('.execute').click();
  assert.equal((await response).status(), 201);
  assert.equal(app.db.listPeople()[0].name, 'Alex Example');
  assert.deepEqual(external, []);
  assert.deepEqual(errors, []);
  console.log('Browser smoke test passed');
} finally {
  await browser?.close();
  await app.close();
}
