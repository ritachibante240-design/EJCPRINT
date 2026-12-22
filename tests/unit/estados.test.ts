import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estadoLocalDoRemoto, estadoRemotoDoLocal } from '../../src/utils/estadoPedidoRemoto.ts';

test('traduz estados nos dois sentidos', () => {
  assert.equal(estadoLocalDoRemoto('PRINTING'), 'Em impressão');
  assert.equal(estadoRemotoDoLocal('Pronto para levantamento'), 'READY_FOR_PICKUP');
});

test('estados desconhecidos não passam', () => {
  assert.equal(estadoLocalDoRemoto('XPTO'), undefined);
  assert.equal(estadoLocalDoRemoto('constructor'), undefined);
  assert.equal(estadoLocalDoRemoto(undefined), undefined);
  assert.equal(estadoRemotoDoLocal('toString'), undefined);
});
