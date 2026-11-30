const prisma = require('../database/prisma');
const { HttpError, responderErro } = require('../utils/httpError');
const { idPositivo, validarSaida } = require('../utils/validacoes');

const incluirMaterial = { material: { select: { id: true, nome: true } } };

async function listarSaidas(req, res) {
  try {
    const saidas = await prisma.saida.findMany({ orderBy: { id: 'asc' }, include: incluirMaterial });
    return res.json(saidas);
  } catch (error) { return responderErro(res, error, 'listar saídas'); }
}

async function buscarSaida(req, res) {
  try {
    const id = idPositivo(req.params.id);
    const saida = await prisma.saida.findUnique({ where: { id }, include: incluirMaterial });
    if (!saida) throw new HttpError(404, 'Saída não encontrada.');
    return res.json(saida);
  } catch (error) { return responderErro(res, error, 'buscar saída'); }
}

// A saída e a baixa do estoque são feitas juntas, evitando saldo negativo.
async function cadastrarSaida(req, res) {
  try {
    const data = validarSaida(req.body);
    const saida = await prisma.$transaction(async tx => {
      const material = await tx.material.findUnique({ where: { id: data.materialId } });
      if (!material) throw new HttpError(404, 'Material não encontrado.');
      const baixa = await tx.material.updateMany({
        where: { id: data.materialId, quantidade: { gte: data.quantidade } },
        data: { quantidade: { decrement: data.quantidade } },
      });
      if (!baixa.count) throw new HttpError(409, 'Estoque insuficiente para registrar esta saída.');
      return tx.saida.create({ data, include: incluirMaterial });
    });
    return res.status(201).json(saida);
  } catch (error) { return responderErro(res, error, 'cadastrar saída'); }
}

// Na edição, devolve a quantidade antiga e aplica a nova baixa dentro da mesma transação.
async function atualizarSaida(req, res) {
  try {
    const id = idPositivo(req.params.id);
    const alteracoes = validarSaida(req.body, true);
    const saida = await prisma.$transaction(async tx => {
      const atual = await tx.saida.findUnique({ where: { id } });
      if (!atual) throw new HttpError(404, 'Saída não encontrada.');
      const materialNovoId = alteracoes.materialId ?? atual.materialId;
      const quantidadeNova = alteracoes.quantidade ?? atual.quantidade;

      await tx.material.update({ where: { id: atual.materialId }, data: { quantidade: { increment: atual.quantidade } } });
      const materialNovo = await tx.material.findUnique({ where: { id: materialNovoId } });
      if (!materialNovo) throw new HttpError(404, 'Material não encontrado.');
      const baixa = await tx.material.updateMany({
        where: { id: materialNovoId, quantidade: { gte: quantidadeNova } },
        data: { quantidade: { decrement: quantidadeNova } },
      });
      if (!baixa.count) throw new HttpError(409, 'Estoque insuficiente para atualizar esta saída.');
      return tx.saida.update({ where: { id }, data: alteracoes, include: incluirMaterial });
    });
    return res.json(saida);
  } catch (error) { return responderErro(res, error, 'atualizar saída'); }
}

async function excluirSaida(req, res) {
  try {
    const id = idPositivo(req.params.id);
    await prisma.$transaction(async tx => {
      const saida = await tx.saida.findUnique({ where: { id } });
      if (!saida) throw new HttpError(404, 'Saída não encontrada.');
      await tx.material.update({ where: { id: saida.materialId }, data: { quantidade: { increment: saida.quantidade } } });
      await tx.saida.delete({ where: { id } });
    });
    return res.status(204).send();
  } catch (error) { return responderErro(res, error, 'excluir saída'); }
}

module.exports = { listarSaidas, buscarSaida, cadastrarSaida, atualizarSaida, excluirSaida };
