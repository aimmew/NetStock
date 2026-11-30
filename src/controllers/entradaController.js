const prisma = require('../database/prisma');
const { HttpError, responderErro } = require('../utils/httpError');
const { idPositivo, validarEntrada } = require('../utils/validacoes');

const incluirMaterial = { material: { select: { id: true, nome: true } } };

async function listarEntradas(req, res) {
  try {
    const entradas = await prisma.entrada.findMany({
      orderBy: { id: 'asc' }, include: incluirMaterial,
    });
    return res.json(entradas);
  } catch (error) { return responderErro(res, error, 'listar entradas'); }
}

async function buscarEntrada(req, res) {
  try {
    const id = idPositivo(req.params.id);
    const entrada = await prisma.entrada.findUnique({ where: { id }, include: incluirMaterial });
    if (!entrada) throw new HttpError(404, 'Entrada não encontrada.');
    return res.json(entrada);
  } catch (error) { return responderErro(res, error, 'buscar entrada'); }
}

// Uma transação salva a entrada E aumenta o saldo; se uma parte falhar, nenhuma é gravada.
async function cadastrarEntrada(req, res) {
  try {
    const data = validarEntrada(req.body);
    const entrada = await prisma.$transaction(async tx => {
      const material = await tx.material.findUnique({ where: { id: data.materialId } });
      if (!material) throw new HttpError(404, 'Material não encontrado.');
      await tx.material.update({ where: { id: data.materialId }, data: { quantidade: { increment: data.quantidade } } });
      return tx.entrada.create({ data, include: incluirMaterial });
    });
    return res.status(201).json(entrada);
  } catch (error) { return responderErro(res, error, 'cadastrar entrada'); }
}

// Edição do histórico recalcula o saldo; mudanças que o deixariam negativo são rejeitadas.
async function atualizarEntrada(req, res) {
  try {
    const id = idPositivo(req.params.id);
    const alteracoes = validarEntrada(req.body, true);
    const entrada = await prisma.$transaction(async tx => {
      const atual = await tx.entrada.findUnique({ where: { id } });
      if (!atual) throw new HttpError(404, 'Entrada não encontrada.');
      const materialId = alteracoes.materialId ?? atual.materialId;
      const quantidade = alteracoes.quantidade ?? atual.quantidade;
      if (materialId !== atual.materialId) {
        const destino = await tx.material.findUnique({ where: { id: materialId } });
        if (!destino) throw new HttpError(404, 'Material de destino não encontrado.');
        const resultado = await tx.material.updateMany({
          where: { id: atual.materialId, quantidade: { gte: atual.quantidade } },
          data: { quantidade: { decrement: atual.quantidade } },
        });
        if (!resultado.count) throw new HttpError(409, 'Não é possível transferir esta entrada: o saldo original ficaria negativo.');
        await tx.material.update({ where: { id: materialId }, data: { quantidade: { increment: quantidade } } });
      } else {
        const diferenca = quantidade - atual.quantidade;
        if (diferenca > 0) {
          await tx.material.update({ where: { id: materialId }, data: { quantidade: { increment: diferenca } } });
        } else if (diferenca < 0) {
          const resultado = await tx.material.updateMany({
            where: { id: materialId, quantidade: { gte: -diferenca } },
            data: { quantidade: { decrement: -diferenca } },
          });
          if (!resultado.count) throw new HttpError(409, 'Não é possível diminuir a entrada: o estoque ficaria negativo.');
        }
      }
      return tx.entrada.update({ where: { id }, data: alteracoes, include: incluirMaterial });
    });
    return res.json(entrada);
  } catch (error) { return responderErro(res, error, 'atualizar entrada'); }
}

async function excluirEntrada(req, res) {
  try {
    const id = idPositivo(req.params.id);
    await prisma.$transaction(async tx => {
      const entrada = await tx.entrada.findUnique({ where: { id } });
      if (!entrada) throw new HttpError(404, 'Entrada não encontrada.');
      const resultado = await tx.material.updateMany({
        where: { id: entrada.materialId, quantidade: { gte: entrada.quantidade } },
        data: { quantidade: { decrement: entrada.quantidade } },
      });
      if (!resultado.count) throw new HttpError(409, 'Não é possível excluir: a entrada já foi utilizada e o saldo ficaria negativo.');
      await tx.entrada.delete({ where: { id } });
    });
    return res.status(204).send();
  } catch (error) { return responderErro(res, error, 'excluir entrada'); }
}

module.exports = {
  listarEntradas, buscarEntrada, cadastrarEntrada, atualizarEntrada, excluirEntrada,
};
