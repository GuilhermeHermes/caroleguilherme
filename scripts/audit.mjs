import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const b = await chromium.launch({ headless: true, executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
for (const largura of [320, 390, 768, 1440]) {
  const ctx = await b.newContext({ viewport: { width: largura, height: 844 } });
  const p = await ctx.newPage();
  const falhas = [];
  p.on('requestfailed', (r) => falhas.push(`${r.url()} — ${r.failure()?.errorText}`));
  await p.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  const dados = await p.evaluate(() => ({
    w: document.documentElement.scrollWidth,
    linksVazios: [...document.querySelectorAll('a')].filter((a) => !a.textContent.trim() && !a.getAttribute('aria-label')).length,
    imgsSemAlt: [...document.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt')).length,
    h1: document.querySelectorAll('h1').length,
    pulo: Boolean(document.querySelector('.pular')),
  }));
  console.log(largura, dados, falhas);
  assert.ok(dados.w <= largura + 2);
  assert.equal(dados.linksVazios, 0);
  assert.equal(dados.imgsSemAlt, 0);
  assert.equal(dados.h1, 1);
  assert.equal(falhas.length, 0);
  await ctx.close();
}
await b.close();
