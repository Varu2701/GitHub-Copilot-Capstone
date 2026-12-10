import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BROWSER_NAMES, indexPageUrl, launchBrowser } from '../support/browser.js';

const CSP_LISTENER_SCRIPT = `
  window.__cspViolations = [];
  document.addEventListener('securitypolicyviolation', (event) => {
    window.__cspViolations.push(event.violatedDirective);
  });
`;
const STYLED_ELEMENT_SELECTOR = 'main';
const EXPECTED_MAX_WIDTH = '640px';

async function openIndexPage(browser) {
  const page = await browser.newPage();
  const consoleErrors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') {
      consoleErrors.push(message.text());
    }
  });
  await page.addInitScript(CSP_LISTENER_SCRIPT);
  await page.goto(indexPageUrl(), { waitUntil: 'load' });
  return { page, consoleErrors };
}

for (const browserName of BROWSER_NAMES) {
  test(`NFR-10 NFR-13 spike: file URL defines SimpleTodo, reports no CSP violation and applies styles in ${browserName}`, async () => {
    const browser = await launchBrowser(browserName);
    try {
      const { page, consoleErrors } = await openIndexPage(browser);
      const namespaceType = await page.evaluate(() => typeof window.SimpleTodo);
      const cspViolations = await page.evaluate(() => window.__cspViolations);
      const maxWidth = await page.evaluate(
        (selector) => window.getComputedStyle(document.querySelector(selector)).maxWidth,
        STYLED_ELEMENT_SELECTOR,
      );

      assert.equal(namespaceType, 'object');
      assert.deepEqual(cspViolations, []);
      assert.deepEqual(consoleErrors, []);
      assert.equal(maxWidth, EXPECTED_MAX_WIDTH);
    } finally {
      await browser.close();
    }
  });
}
