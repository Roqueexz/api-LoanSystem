import test from 'node:test';
import assert from 'node:assert/strict';
import Parcela from '../dist/model/Parcela.js';

async function cronograma(campos = {}, pagas = []) {
  const inseridas = [];
  const executor = { async query(sql, [, numero, valor, data]) {
    assert.match(sql, /insert into parcela/i);
    inseridas.push({ numero, centavos: Math.round(valor * 100), mes: data.getMonth() + 1, dia: data.getDate() });
  }};
  await Parcela.gerarParcelas({
    id_emprestimo: 1, id_cliente: 1, valor_emprestimo: 100, juros: 10, tipo_juros: 'simples',
    num_parcelas: 3, data_emprestimo: new Date(2026, 0, 31, 12), ...campos
  }, executor, pagas);
  return inseridas;
}

for (const [tipo, ultimo] of [['simples', 4334], ['compostos', 4436]]) {
  test('Juros ' + tipo + ' e ajuste da última parcela', async () => {
    const linhas = await cronograma({ tipo_juros: tipo });
    const base = tipo === 'simples' ? 4333 : 4437;
    assert.deepEqual(linhas.map(p => p.centavos), [base, base, ultimo]);
    assert.deepEqual(linhas.map(p => [p.mes, p.dia]), [[2, 28], [3, 31], [4, 30]]);
  });
}
test('Centavos de arredondamento em doze parcelas sem juros', async () => {
  const linhas = await cronograma({ juros: 0, num_parcelas: 12, valor_parcela: 8.33 });
  assert.equal(linhas.length, 12);
  assert.equal(linhas.at(-1).centavos, 837);
  assert.equal(linhas.reduce((s,p) => s + p.centavos, 0), 10000);
});
test('Edição preserva a parcela já paga fora de ordem', async () => {
  const linhas = await cronograma({}, [{numero_parcela: 2, valor_pago: '40.00'}]);
  assert.deepEqual(linhas.map(p => [p.numero, p.centavos]), [[1, 4500], [3, 4500]]);
});
