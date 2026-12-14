/** Verifica renderização e interações reais no Chromium (celular e desktop). */
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { PNG } from 'pngjs';

const base = process.env.URL || 'http://127.0.0.1:4173';
const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
const erros = [];
await mkdir('/tmp/opencode/casamento-check', { recursive: true });

for (const [nome, viewport, mobile] of [
  ['celular', { width: 390, height: 844 }, true],
  ['desktop', { width: 1440, height: 900 }, false],
]) {
  const ctx = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erros.push(`${nome}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') erros.push(`${nome}: ${m.text()}`); });
  const response = await page.goto(base, { waitUntil: 'networkidle' });
  assert.equal(response.status(), 200);
  await page.screenshot({ path: `/tmp/opencode/casamento-check/${nome}-hero.png` });
  {
    const png = PNG.sync.read(await readFile(`/tmp/opencode/casamento-check/${nome}-hero.png`));
    const rgb = (x, y) => { const i = (y * png.width + x) * 4; return [...png.data.subarray(i, i + 3)]; };
    const pixels = [rgb(10, 10), rgb(Math.floor(png.width / 2), Math.floor(png.height / 2)), rgb(png.width - 10, 10)];
    const colors = new Set();
    for (let y = 0; y < png.height; y += 15) { for (let x = 0; x < png.width; x += 15) colors.add(rgb(x, y).join(',')); }
    console.log(`${nome}: ${colors.size} cores distintas amostradas no hero`);
    assert.ok(colors.size > 20, `hero ${nome} parece vazio`);
    console.log(`${nome}: pixels hero canto/centro/canto=${JSON.stringify(pixels)}`);
  }
  await page.screenshot({ path: `/tmp/opencode/casamento-check/${nome}-completa.png`, fullPage: true });

  const titulo = await page.title();
  assert.ok(titulo.includes('Carol & Guilherme'));
  const h1 = await page.locator('h1').textContent();
  assert.ok(h1.includes('Carol') && h1.includes('Guilherme'));
  const contagem = await page.locator('[data-unidade="dias"]').textContent();
  assert.match(contagem, /^\d+$/);
  const qr = await page.locator('.pix__qr').count();
  assert.equal(qr, 0);
  const larguraDocumento = await page.evaluate(() => document.documentElement.scrollWidth);
  console.log(`${nome}: viewport=${viewport.width}px doc=${larguraDocumento}px título=${titulo} dias=${contagem} QR=${qr}`);
  assert.ok(larguraDocumento <= viewport.width + 2, `overflow horizontal ${nome}: ${larguraDocumento} > ${viewport.width}`);

  await page.getByRole('link', { name: 'Conhecer as ideias de presentes' }).click();
  await page.waitForURL('**/presentes.html');
  assert.equal(await page.locator('.pix__qr').count(), 1);
  await page.locator('.pix__copiar').click();
  await page.waitForTimeout(200);
  const status = await page.locator('[data-status-copiar]').textContent();
  assert.match(status, /Copiado/);
  const colado = await page.evaluate(() => navigator.clipboard.readText());
  assert.ok(colado.startsWith('00020126'));
  const crc = colado.slice(-4);
  assert.match(crc, /^[A-F0-9]{4}$/);
  console.log(`${nome}: Pix copiado (${colado.length} caracteres; CRC=${crc}); feedback=${status}`);

  await page.getByRole('link', { name: 'Voltar ao convite' }).first().click();
  await page.waitForURL(base + '/');
  await page.locator('a[href="#local"]').click();
  await page.waitForTimeout(450);
  assert.equal(new URL(page.url()).hash, '#local');
  await ctx.close();
}

console.log('Erros no console:', erros);
assert.equal(erros.length, 0, erros.join('\n'));
await browser.close();
