const { HttpError } = require('./httpError');
const MAX = 2147483647;

async function alterarSaldo(tx, materialId, diferenca) {
  if (!diferenca) return;
  const material = await tx.material.findUnique({ where: { id: materialId } });
  if (!material) throw new HttpError(404, 'Material não encontrado.');
  const novoSaldo = material.quantidade + diferenca;
  if (novoSaldo < 0) throw new HttpError(409, 'Operação deixaria o estoque negativo.');
  if (novoSaldo > MAX) throw new HttpError(400, 'Operação excederia o saldo máximo permitido.');
  if (diferenca < 0) {
    // Evita baixa concorrente acima do saldo real.
    const resultado = await tx.material.updateMany({
      where: { id: materialId, quantidade: { gte: -diferenca } },
      data: { quantidade: { decrement: -diferenca } },
    });
    if (!resultado.count) throw new HttpError(409, 'Saldo insuficiente.');
  } else {
    await tx.material.update({ where: { id: materialId }, data: { quantidade: { increment: diferenca } } });
  }
}

async function trocarSaldo(tx, anterior, proximo) {
  // Reverte a contribuição antiga e aplica a nova. A transação faz rollback se falhar.
  if (anterior.materialId === proximo.materialId) {
    await alterarSaldo(tx, anterior.materialId, proximo.delta - anterior.delta);
  } else {
    await alterarSaldo(tx, anterior.materialId, -anterior.delta);
    await alterarSaldo(tx, proximo.materialId, proximo.delta);
  }
}
module.exports = { alterarSaldo, trocarSaldo };
