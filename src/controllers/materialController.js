const prisma = require('../database/prisma');
const { HttpError, responderErro } = require('../utils/httpError');
const { idPositivo, validarMaterial } = require('../utils/validacoes');

async function listarMateriais(req, res) {
  try {
    const materiais = await prisma.material.findMany({ orderBy: { id: 'asc' } });
    return res.json(materiais);
  } catch (error) {
    return responderErro(res, error, 'listar materiais');
  }
}

async function buscarMaterial(req, res) {
  try {
    const id = idPositivo(req.params.id);
    const material = await prisma.material.findUnique({ where: { id } });
    if (!material) throw new HttpError(404, 'Material não encontrado.');
    return res.json(material);
  } catch (error) {
    return responderErro(res, error, 'buscar material');
  }
}

async function cadastrarMaterial(req, res) {
  try {
    const data = validarMaterial(req.body);
    data.quantidade ??= 0;
    data.aptoReutilizacao ??= null;
    if (data.classificacao === 'NOVO' && data.aptoReutilizacao !== null) {
      throw new HttpError(400, 'aptoReutilizacao só se aplica a material devolvido em comodato.');
    }
    const material = await prisma.material.create({ data });
    return res.status(201).json(material);
  } catch (error) {
    return responderErro(res, error, 'cadastrar material');
  }
}

async function atualizarMaterial(req, res) {
  try {
    const id = idPositivo(req.params.id);
    const data = validarMaterial(req.body, true);
    const existente = await prisma.material.findUnique({ where: { id } });
    if (!existente) throw new HttpError(404, 'Material não encontrado.');
    const classeFinal = data.classificacao ?? existente.classificacao;
    // Se mudou para NOVO, apaga o marcador de aptidão do comodato.
    if (classeFinal === 'NOVO') {
      if (data.aptoReutilizacao !== undefined && data.aptoReutilizacao !== null) {
        throw new HttpError(400, 'aptoReutilizacao só se aplica a material devolvido.');
      }
      data.aptoReutilizacao = null;
    }
    // O saldo de um item com movimentação não pode ser editado por fora do histórico.
    if (Object.hasOwn(data, 'quantidade') && data.quantidade !== existente.quantidade) {
      const possuiEntrada = (await prisma.entrada.count({ where: { materialId: id } })) > 0;
      const possuiSaida = (await prisma.saida.count({ where: { materialId: id } })) > 0;
      const possuiDevolucao = (await prisma.devolucaoComodato.count({ where: { materialId: id } })) > 0;
      const possuiAjuste = (await prisma.ajusteEstoque.count({ where: { materialId: id } })) > 0;
      if (possuiEntrada || possuiSaida || possuiDevolucao || possuiAjuste) {
        throw new HttpError(409, 'Este material possui entradas. Altere o saldo por movimentações, não por edição direta.');
      }
    }
    const material = await prisma.material.update({ where: { id }, data });
    return res.json(material);
  } catch (error) {
    return responderErro(res, error, 'atualizar material');
  }
}

async function excluirMaterial(req, res) {
  try {
    const id = idPositivo(req.params.id);
    const existente = await prisma.material.findUnique({ where: { id } });
    if (!existente) throw new HttpError(404, 'Material não encontrado.');
    if ((await prisma.entrada.count({ where: { materialId: id } })) || (await prisma.saida.count({ where: { materialId: id } })) || (await prisma.devolucaoComodato.count({ where: { materialId: id } })) || (await prisma.ajusteEstoque.count({ where: { materialId: id } }))) {
      throw new HttpError(409, 'Material com movimentações registradas não pode ser excluído; o histórico deve ser preservado.');
    }
    await prisma.material.delete({ where: { id } });
    return res.status(204).send();
  } catch (error) {
    return responderErro(res, error, 'excluir material');
  }
}

module.exports = {
  listarMateriais, buscarMaterial, cadastrarMaterial, atualizarMaterial, excluirMaterial,
};
