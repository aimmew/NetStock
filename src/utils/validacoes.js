const { HttpError } = require('./httpError');
const MAX_INT = 2147483647;

function idPositivo(value, campo = 'id') {
  const valor = typeof value === 'number' ? String(value) : value;
  if (typeof valor !== 'string' || !/^[1-9]\d*$/.test(valor)) {
    throw new HttpError(400, `${campo} deve ser um inteiro positivo.`);
  }
  const numero = Number(valor);
  if (!Number.isSafeInteger(numero) || numero > MAX_INT) {
    throw new HttpError(400, `${campo} está fora do intervalo permitido.`);
  }
  return numero;
}

function inteiro(value, campo, minimo) {
  if (!Number.isInteger(value) || value < minimo || value > MAX_INT) {
    throw new HttpError(400, `${campo} deve ser um número inteiro ${minimo === 0 ? 'não negativo' : 'positivo'}.`);
  }
  return value;
}

function corpoObjeto(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Envie um objeto JSON válido.');
  }
  return body;
}

function camposPermitidos(obj, campos) {
  for (const key of Object.keys(obj)) {
    if (!campos.includes(key)) throw new HttpError(400, `Campo não permitido: ${key}.`);
  }
}

function texto(value, campo, maxLength = 120) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
    throw new HttpError(400, `${campo} deve ser um texto não vazio com até ${maxLength} caracteres.`);
  }
  return value.trim();
}

function classificacao(value) {
  const t = texto(value, 'classificacao', 60)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toUpperCase().replace(/[\s-]+/g, '_');
  if (t === 'NOVO' || t === 'NOVOS') return 'NOVO';
  if (['DEVOLVIDO', 'COMODATO', 'DEVOLVIDO_EM_COMODATO', 'DEVOLVIDO_COMODATO'].includes(t)) {
    return 'DEVOLVIDO_COMODATO';
  }
  throw new HttpError(400, 'classificacao deve ser NOVO ou DEVOLVIDO_COMODATO.');
}

function validarMaterial(body, parcial = false) {
  const obj = corpoObjeto(body);
  camposPermitidos(obj, ['nome', 'quantidade', 'classificacao', 'aptoReutilizacao']);
  if (!parcial && (!Object.hasOwn(obj, 'nome') || !Object.hasOwn(obj, 'classificacao'))) {
    throw new HttpError(400, 'nome e classificacao são obrigatórios.');
  }
  if (parcial && Object.keys(obj).length === 0) {
    throw new HttpError(400, 'Informe ao menos um campo para atualizar.');
  }
  const data = {};
  if (Object.hasOwn(obj, 'nome')) data.nome = texto(obj.nome, 'nome');
  if (Object.hasOwn(obj, 'quantidade')) data.quantidade = inteiro(obj.quantidade, 'quantidade', 0);
  if (Object.hasOwn(obj, 'classificacao')) data.classificacao = classificacao(obj.classificacao);
  if (Object.hasOwn(obj, 'aptoReutilizacao')) {
    if (obj.aptoReutilizacao !== null && typeof obj.aptoReutilizacao !== 'boolean') {
      throw new HttpError(400, 'aptoReutilizacao deve ser true, false ou null.');
    }
    data.aptoReutilizacao = obj.aptoReutilizacao;
  }
  return data;
}

function validarEntrada(body, parcial = false) {
  const obj = corpoObjeto(body);
  camposPermitidos(obj, ['materialId', 'quantidade', 'observacao']);
  if (!parcial && (!Object.hasOwn(obj, 'materialId') || !Object.hasOwn(obj, 'quantidade'))) {
    throw new HttpError(400, 'materialId e quantidade são obrigatórios.');
  }
  if (parcial && Object.keys(obj).length === 0) {
    throw new HttpError(400, 'Informe ao menos um campo para atualizar.');
  }
  const data = {};
  if (Object.hasOwn(obj, 'materialId')) data.materialId = idPositivo(obj.materialId, 'materialId');
  if (Object.hasOwn(obj, 'quantidade')) data.quantidade = inteiro(obj.quantidade, 'quantidade', 1);
  if (Object.hasOwn(obj, 'observacao')) {
    data.observacao = obj.observacao === null ? null : texto(obj.observacao, 'observacao', 255);
  }
  return data;
}

function validarSaida(body, parcial = false) {
  const obj = corpoObjeto(body);
  camposPermitidos(obj, ['materialId', 'quantidade', 'observacao']);
  if (!parcial && (!Object.hasOwn(obj, 'materialId') || !Object.hasOwn(obj, 'quantidade'))) {
    throw new HttpError(400, 'materialId e quantidade são obrigatórios.');
  }
  if (parcial && Object.keys(obj).length === 0) {
    throw new HttpError(400, 'Informe ao menos um campo para atualizar.');
  }
  const data = {};
  if (Object.hasOwn(obj, 'materialId')) data.materialId = idPositivo(obj.materialId, 'materialId');
  if (Object.hasOwn(obj, 'quantidade')) data.quantidade = inteiro(obj.quantidade, 'quantidade', 1);
  if (Object.hasOwn(obj, 'observacao')) {
    data.observacao = obj.observacao === null ? null : texto(obj.observacao, 'observacao', 255);
  }
  return data;
}

module.exports = { idPositivo, validarMaterial, validarEntrada, validarSaida };
