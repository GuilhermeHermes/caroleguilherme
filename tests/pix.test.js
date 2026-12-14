import test from 'node:test';
import assert from 'node:assert/strict';
import { crc16, gerarPayloadPix, normalizarChave, validarCrc } from '../build/pix.js';
import config from '../site.config.js';

// Teste CRC16/CCITT-FALSE de referência (ISO/IEC 13239):
test('CRC16-CCITT-FALSE usa vetor conhecido', () => {
  assert.equal(crc16('123456789'), '29B1');
});

test('telefone brasileiro vira chave Pix em formato internacional', () => {
  assert.equal(normalizarChave('telefone', '84994820442'), '+5584994820442');
  assert.equal(normalizarChave('telefone', '+55 (84) 99482-0442'), '+5584994820442');
});

test('payload Pix da configuração tem CRC válido e valor em aberto', () => {
  const p = gerarPayloadPix(config.pix);
  assert.equal(validarCrc(p), true);
  assert.ok(p.includes('br.gov.bcb.pix'));
  assert.ok(p.includes('+5584994820442'));
  assert.ok(p.includes('Guilherme Hermes'));
  assert.ok(p.includes('Macaiba'));
  assert.ok(!p.includes('540')); // sem campo de valor (ID 54)
  assert.equal(validarCrc(p.slice(0, -4) + '0000'), false);
});
