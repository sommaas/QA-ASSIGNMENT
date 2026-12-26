// Accessibility smoke with axe-core (NFR-08): WCAG 2.1 A and AA, impact critical or serious.
const { AxeBuilder } = require('@axe-core/playwright');
const { test, expect, knownDefect } = require('../../src/fixtures/test');
const { HomePage } = require('../../src/pages/home.page');
const { LoginPage } = require('../../src/pages/login.page');

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function scan(page, testInfo) {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const grave = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
    .map((v) => ({ rule: v.id, impact: v.impact, nodes: v.nodes.length, first: v.nodes[0].target.join(' ') }));
  await testInfo.attach('axe-violations.json', { body: JSON.stringify(grave, null, 2), contentType: 'application/json' });
  return grave;
}

test('TC-CAT-049 NFR-08 the home page has no critical or serious accessibility violation @a11y @known-defect', async ({ page }, testInfo) => {
  const home = new HomePage(page);
  await home.goto();
  await expect(home.cards).toHaveCount(9);
  const found = await scan(page, testInfo);
  knownDefect(testInfo, 'D53', 'axe reports the rules label-content-name-mismatch and list (serious) on the home page');
  expect(found).toEqual([]);
});

test('TC-AUTH-070 NFR-08 the login page has no critical or serious accessibility violation @a11y @known-defect', async ({ page }, testInfo) => {
  const login = new LoginPage(page);
  await login.goto();
  await expect(login.email).toBeVisible();
  const found = await scan(page, testInfo);
  knownDefect(testInfo, 'D53', 'axe reports the rules button-name (critical) and label-content-name-mismatch (serious) on the login page');
  expect(found).toEqual([]);
});
