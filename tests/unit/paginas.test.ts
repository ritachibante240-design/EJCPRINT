import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatarListaPaginas, interpretarListaPaginas, numeroWhatsApp } from '../../src/utils/listaPaginas.ts';

test('lê listas de páginas com e sem espaços', () => {
  for (const texto of ['1, 5, 8-10', '1, 5, 8 - 10', '1 5 8-10', '1;5;8 – 10']) {
    assert.deepEqual(interpretarListaPaginas(texto, 1, 20), { paginas: [1, 5, 8, 9, 10] }, texto);
  }
});

test('recusa páginas inválidas ou fora do intervalo', () => {
  assert.ok(interpretarListaPaginas('', 1, 20).erro);
  assert.ok(interpretarListaPaginas('8-', 1, 20).erro);
  assert.ok(interpretarListaPaginas('10-8', 1, 20).erro);
  assert.ok(interpretarListaPaginas('25', 1, 20).erro);
  assert.ok(interpretarListaPaginas('abc', 1, 20).erro);
});

test('formata páginas seguidas como intervalo', () => {
  assert.equal(formatarListaPaginas([1, 5, 8, 9, 10]), '1, 5, 8-10');
  assert.equal(formatarListaPaginas([]), '');
});

test('número de WhatsApp de Moçambique', () => {
  assert.equal(numeroWhatsApp('84 000 0000'), '258840000000');
  assert.equal(numeroWhatsApp('+258 84 000 0000'), '258840000000');
  assert.equal(numeroWhatsApp('123'), null);
});
