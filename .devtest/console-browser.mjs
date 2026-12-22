// Ember 2.0 opens on Today. These suites cover the original console, which is still
// one tap away, so every page they open starts there. Everything else is Playwright.
import { chromium as playwright } from 'playwright';
const startOnConsole = () => { window.__EMBER_START = 'ops'; };
function wrap(browser) {
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (options) => { const context = await newContext(options); await context.addInitScript(startOnConsole); return context; };
  const newPage = browser.newPage.bind(browser);
  browser.newPage = async (options) => { const page = await newPage(options); await page.addInitScript(startOnConsole); return page; };
  return browser;
}
export const chromium = {
  ...playwright,
  executablePath: () => playwright.executablePath(),
  launch: async (options) => wrap(await playwright.launch(options)),
  launchPersistentContext: async (dir, options) => { const context = await playwright.launchPersistentContext(dir, options); await context.addInitScript(startOnConsole); return context; },
};
