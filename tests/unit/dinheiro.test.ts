import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularFaltaCentavos, determinarTipoPagamento, paraCentavos } from '../../src/utils/dinheiro.ts';
import { formatarDinheiro } from '../../src/utils/formatters.ts';

test('aceita pagar exatamente o que falta, mesmo com cêntimos', () => {
  const falta = calcularFaltaCentavos(150.7, 100.5);
  assert.equal(falta, 5020);
  assert.ok(paraCentavos(50.2) <= falta, '50,20 MT deve ser aceite');
  assert.ok(paraCentavos(50.21) > falta, '50,21 MT deve ser recusado');
});

test('0,1 + 0,2 fecha um pedido de 0,30', () => {
  assert.equal(calcularFaltaCentavos(0.3, 0.1 + 0.2), 0);
  assert.equal(calcularFaltaCentavos(0.3, 0.1), 20);
});

test('falta nunca é negativa', () => {
  assert.equal(calcularFaltaCentavos(100, 120), 0);
});

test('tipo de pagamento: total, sinal e saldo', () => {
  assert.equal(determinarTipoPagamento(258, 0, 258), 'TOTAL');
  assert.equal(determinarTipoPagamento(258, 0, 129), 'SINAL');
  assert.equal(determinarTipoPagamento(258, 129, 129), 'SALDO');
  assert.equal(determinarTipoPagamento(150.7, 0, 150.7), 'TOTAL');
});

test('dinheiro aparece com vírgula e MT', () => {
  assert.match(formatarDinheiro(258), /^258,00\sMT$/);
  assert.match(formatarDinheiro(0.7), /^0,70\sMT$/);
  assert.match(formatarDinheiro(null), /^0,00\sMT$/);
});
