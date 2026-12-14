import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import config from '../site.config.js';
import { dataEvento, datasFormatadas, renderHead, renderSecoes, renderPresentes } from '../build/render.js';

test('data e hora em Natal são um instante correto no UTC', () => {
  assert.equal(dataEvento(config).toISOString(), '2027-09-06T18:30:00.000Z');
  assert.equal(datasFormatadas(config).extenso, '6 de setembro de 2027');
  assert.equal(datasFormatadas(config).semana, 'segunda-feira');
});

test('head inclui Open Graph absoluto no deploy', () => {
  const html = renderHead(config, 'https://casamento.exemplo.com');
  assert.ok(html.includes('https://casamento.exemplo.com/og.jpg'));
  assert.ok(html.includes('twitter:card'));
});

test('convite renderiza placeholders, Paraty e link para presentes', () => {
  const html = renderSecoes(config, new Map());
  for (const id of ['contagem', 'mensagem', 'pedido', 'momentos', 'local', 'presentes']) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
  assert.ok(html.includes('foto--vazia'));
  assert.ok(html.includes('Paraty'));
  assert.ok(html.includes('/presentes.html'));
  assert.ok(html.includes('/casamento.ics'));
  assert.ok(html.includes('https://maps.google.com/maps?'));
});

test('página de presentes tem sugestões, Pix e voltar', () => {
  const html = renderPresentes(config);
  assert.ok(html.includes('Para a casa que vem aí'));
  assert.ok(html.includes('Com a sua assinatura'));
  assert.ok(html.includes('Para viver juntos'));
  assert.ok(html.includes('data-copiar="pix-payload"'));
  assert.ok(html.includes('QR Code do Pix'));
  assert.ok(html.includes('Voltar ao convite'));
  assert.ok(renderHead(config, 'https://exemplo.com', 'presentes').includes('https://exemplo.com/presentes.html'));
});

test('calendário tem data UTC correta e CRLF', () => {
  const ics = readFileSync('public/casamento.ics', 'utf8');
  assert.ok(ics.includes('DTSTART:20270906T183000Z\r\n'));
  assert.ok(ics.includes('DTEND:20270907T003000Z\r\n'));
  assert.ok(ics.includes('BEGIN:VEVENT\r\n'));
});
