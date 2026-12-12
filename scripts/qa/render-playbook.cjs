// Render docs/finale/playbook.html to docs/finale/Unisay-Finale-Playbook.pdf and report any page whose content overflows (over > 0 = fix it).
const { chromium } = require('playwright'); const path = require('path');
const out = path.resolve(__dirname, '../../docs/finale');
(async () => {
  const browser = await chromium.launch(); const page = await browser.newPage();
  await page.goto('file://' + path.join(out, 'playbook.html'), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  console.log(JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('.page')].map((p, i) => ({ page: i + 1, over: p.scrollHeight - p.clientHeight })))));
  await page.pdf({ path: path.join(out, 'Unisay-Finale-Playbook.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
  await browser.close();
})();
