import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularImpressao } from '../../src/utils/calcularImpressao.ts';

test('frente única: uma folha por página', () => {
  const r = calcularImpressao(43, 2, false);
  assert.equal(r.totalPaginasImpressas, 86);
  assert.equal(r.totalFolhas, 86);
});

test('frente e verso: arredonda folhas para cima', () => {
  const r = calcularImpressao(43, 2, true);
  assert.equal(r.folhasPorCopia, 22);
  assert.equal(r.totalFolhas, 44);
});

test('recusa páginas ou cópias inválidas', () => {
  assert.throws(() => calcularImpressao(0, 1, false));
  assert.throws(() => calcularImpressao(10, 0, false));
  assert.throws(() => calcularImpressao(1.5, 1, false));
  assert.throws(() => calcularImpressao(Number.NaN, 1, false));
});
