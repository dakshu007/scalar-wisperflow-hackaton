// Render docs/finale/guide.html to docs/finale/Unisay-Finale-Preparation-Guide.pdf (A4, page numbers in the footer).
// Usually run through render-guide.py, which also fills in the page numbers on the contents page.
const { chromium } = require('playwright'); const path = require('path');
const dir = path.resolve(__dirname, '../../docs/finale');
(async () => {
  const browser = await chromium.launch(); const page = await browser.newPage();
  await page.goto('file://' + path.join(dir, 'guide.html'), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const broken = await page.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src));
  if (broken.length) console.log('BROKEN IMAGES', broken);
  await page.pdf({
    path: path.join(dir, 'Unisay-Finale-Preparation-Guide.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true,
    displayHeaderFooter: true, headerTemplate: '<span></span>',
    footerTemplate: '<div style="width:100%;font-family:sans-serif;font-size:7.5pt;color:#9a9992;padding:0 15mm;display:flex;justify-content:space-between"><span>Unisay · Finale preparation guide</span><span class="pageNumber"></span></div>',
    margin: { top: '15mm', bottom: '17mm', left: '15mm', right: '15mm' },
  });
  await browser.close();
})();
