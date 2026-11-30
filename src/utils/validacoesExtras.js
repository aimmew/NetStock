const { HttpError } = require('./httpError');
const { idPositivo } = require('./validacoes');
const MAX = 2147483647;
function validar(body, tipo, parcial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Envie um objeto JSON.');
  const keys = tipo === 'devolucao' ? ['materialId', 'quantidade', 'aptoReutilizacao', 'observacao'] : ['materialId', 'tipo', 'quantidade', 'motivo'];
  for (const k of Object.keys(body)) if (!keys.includes(k)) throw new HttpError(400, `Campo não permitido: ${k}.`);
  if (parcial && !Object.keys(body).length) throw new HttpError(400, 'Informe ao menos um campo.');
  if (!parcial && keys.slice(0, tipo === 'devolucao' ? 3 : 4).some(k => !Object.hasOwn(body, k))) {
    throw new HttpError(400, 'Informe os campos obrigatórios.');
  }
  const data = {};
  if (Object.hasOwn(body, 'materialId')) data.materialId = idPositivo(body.materialId, 'materialId');
  if (Object.hasOwn(body, 'quantidade')) {
    if (!Number.isInteger(body.quantidade) || body.quantidade < 1 || body.quantidade > MAX) throw new HttpError(400, 'quantidade deve ser inteiro positivo.');
    data.quantidade = body.quantidade;
  }
  if (Object.hasOwn(body, 'observacao')) {
    if (body.observacao !== null && (typeof body.observacao !== 'string' || !body.observacao.trim() || body.observacao.length > 255)) throw new HttpError(400, 'observacao inválida.');
    data.observacao = body.observacao?.trim() ?? null;
  }
  if (Object.hasOwn(body, 'aptoReutilizacao')) {
    if (typeof body.aptoReutilizacao !== 'boolean') throw new HttpError(400, 'aptoReutilizacao deve ser booleano.');
    data.aptoReutilizacao = body.aptoReutilizacao;
  }
  if (Object.hasOwn(body, 'tipo')) {
    if (!['ACRESCIMO', 'REDUCAO'].includes(body.tipo)) throw new HttpError(400, 'tipo deve ser ACRESCIMO ou REDUCAO.');
    data.tipo = body.tipo;
  }
  if (Object.hasOwn(body, 'motivo')) {
    if (typeof body.motivo !== 'string' || body.motivo.trim().length < 4 || body.motivo.trim().length > 255) throw new HttpError(400, 'motivo deve ter entre 4 e 255 caracteres.');
    data.motivo = body.motivo.trim();
  }
  return data;
}
module.exports = { validar };
