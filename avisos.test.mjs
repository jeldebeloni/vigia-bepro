import { test } from 'node:test';
import assert from 'node:assert/strict';
import { montarCorpoCromatico, enviarCromatico } from './avisos.mjs';

const agora = Date.parse('2026-12-11T15:00:00Z');

test('corpo do Cromático traz tipo queda e cada alvo com url, status, erro e desde', () => {
  const c = montarCorpoCromatico(
    [
      { nome: 'Manychato', url: 'https://manychato.jeldebeloni.com.br/', status: 'caiu', erro: 'respondeu com erro 500', desde: agora },
      { nome: 'Loja BePro', url: 'https://usebepro.com.br/', status: 'voltou', desde: agora - 3_600_000 },
    ],
    agora,
  );
  assert.equal(c.tipo, 'queda');
  assert.match(c.mensagem, /Manychato \| url: https:\/\/manychato\.jeldebeloni\.com\.br\/ \| status: caiu \| erro: respondeu com erro 500 \| fora desde 11\/12\/2026,? 12:00/);
  assert.match(c.mensagem, /Loja BePro .*status: voltou .*ficou fora desde 11\/12\/2026,? 11:00.*voltou em 11\/12\/2026,? 12:00/);
});

test('sem URL ou chave do Cromático o envio falha (não pula calado)', async () => {
  await assert.rejects(enviarCromatico({ tipo: 'queda', mensagem: 'x' }, {}), /faltam no cofre/);
});

test('em simulação não envia nada', async () => {
  await enviarCromatico({ tipo: 'queda', mensagem: 'x' }, { SIMULAR: '1' });
});
