// Testes sem bibliotecas externas: executam inclusive antes do npm install.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const dados = { materiais: new Map(), entradas: new Map(), saidas: new Map(), nextMaterial: 1, nextEntrada: 1, nextSaida: 1 };
const clone = obj => structuredClone(obj);
const p2025 = () => Object.assign(new Error('Registro ausente'), { code: 'P2025' });
const materialOutput = item => item ? clone(item) : null;
const saidaOutput = (item, options = {}) => {
  if (!item) return null;
  const result = clone(item);
  if (options.include?.material) {
    const m = dados.materiais.get(item.materialId);
    result.material = m ? { id: m.id, nome: m.nome } : null;
  }
  return result;
};
const entradaOutput = (item, options = {}) => {
  if (!item) return null;
  const result = clone(item);
  if (options.include?.material) {
    const m = dados.materiais.get(item.materialId);
    result.material = m ? { id: m.id, nome: m.nome } : null;
  }
  return result;
};
const prismaFalso = {
  material: {
    async findMany() { return [...dados.materiais.values()].map(materialOutput); },
    async findUnique({ where }) { return materialOutput(dados.materiais.get(where.id)); },
    async count({ where }) { return [...dados.materiais.values()].filter(x => x.id === where.id).length; },
    async create({ data }) {
      const id = dados.nextMaterial++;
      const item = { id, ...clone(data) };
      dados.materiais.set(id, item); return clone(item);
    },
    async update({ where, data }) {
      const item = dados.materiais.get(where.id);
      if (!item) throw p2025();
      for (const [key, value] of Object.entries(data)) {
        if (key === 'quantidade' && typeof value === 'object') {
          if (value.increment) item.quantidade += value.increment;
          if (value.decrement) item.quantidade -= value.decrement;
        } else item[key] = value;
      }
      return clone(item);
    },
    async updateMany({ where, data }) {
      const item = dados.materiais.get(where.id);
      if (!item || (where.quantidade?.gte !== undefined && item.quantidade < where.quantidade.gte)) {
        return { count: 0 };
      }
      if (data.quantidade.increment) item.quantidade += data.quantidade.increment;
      if (data.quantidade.decrement) item.quantidade -= data.quantidade.decrement;
      return { count: 1 };
    },
    async delete({ where }) {
      const old = dados.materiais.get(where.id);
      if (!old) throw p2025();
      if ([...dados.entradas.values()].some(e => e.materialId === where.id) || [...dados.saidas.values()].some(e => e.materialId === where.id)) {
        throw Object.assign(new Error('FK'), { code: 'P2003' });
      }
      dados.materiais.delete(where.id); return clone(old);
    },
  },
  entrada: {
    async findMany(options = {}) { return [...dados.entradas.values()].map(x => entradaOutput(x, options)); },
    async findUnique({ where, ...options }) { return entradaOutput(dados.entradas.get(where.id), options); },
    async count({ where }) { return [...dados.entradas.values()].filter(x => x.materialId === where.materialId).length; },
    async create({ data, ...options }) {
      const id = dados.nextEntrada++;
      const item = { id, ...clone(data) };
      dados.entradas.set(id, item); return entradaOutput(item, options);
    },
    async update({ where, data, ...options }) {
      const item = dados.entradas.get(where.id);
      if (!item) throw p2025();
      Object.assign(item, clone(data)); return entradaOutput(item, options);
    },
    async delete({ where }) {
      const item = dados.entradas.get(where.id);
      if (!item) throw p2025();
      dados.entradas.delete(where.id); return clone(item);
    },
  },
  saida: {
    async findMany(options = {}) { return [...dados.saidas.values()].map(x => saidaOutput(x, options)); },
    async findUnique({ where, ...options }) { return saidaOutput(dados.saidas.get(where.id), options); },
    async count({ where }) { return [...dados.saidas.values()].filter(x => x.materialId === where.materialId).length; },
    async create({ data, ...options }) { const id = dados.nextSaida++; const item = { id, ...clone(data) }; dados.saidas.set(id, item); return saidaOutput(item, options); },
    async update({ where, data, ...options }) { const item = dados.saidas.get(where.id); if (!item) throw p2025(); Object.assign(item, clone(data)); return saidaOutput(item, options); },
    async delete({ where }) { const item = dados.saidas.get(where.id); if (!item) throw p2025(); dados.saidas.delete(where.id); return clone(item); },
  },
  devolucaoComodato: { async count(){ return 0; } },
  ajusteEstoque: { async count(){ return 0; } },
  async $transaction(fn) {
    const snapshot = clone(dados);
    try { return await fn(prismaFalso); }
    catch (err) {
      dados.materiais = snapshot.materiais;
      dados.entradas = snapshot.entradas;
      dados.saidas = snapshot.saidas;
      dados.nextMaterial = snapshot.nextMaterial;
      dados.nextEntrada = snapshot.nextEntrada;
      dados.nextSaida = snapshot.nextSaida;
      throw err;
    }
  },
};

// Injeta um banco falso antes de carregar os controllers para isolar a parte 4.
const dbPath = require.resolve('../src/database/prisma');
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: prismaFalso };
const materiais = require('../src/controllers/materialController');
const entradas = require('../src/controllers/entradaController');
const saidas = require('../src/controllers/saidaController');
const auth = require('../src/middlewares/requireAuth');

const resposta = () => ({
  code: 200, body: null, ended: false,
  status(n) { this.code = n; return this; },
  json(body) { this.body = body; this.ended = true; return this; },
  send() { this.ended = true; return this; },
});
async function executar(fn, { body = undefined, id = undefined } = {}) {
  const res = resposta();
  await fn({ body, params: { id } }, res);
  return res;
}

test('CRUD de materiais: cadastrar, listar, buscar, alterar e excluir', async () => {
  const criado = await executar(materiais.cadastrarMaterial, { body: { nome: 'Cabo de rede', classificacao: 'Novo', quantidade: 10 } });
  assert.equal(criado.code, 201);
  assert.equal(criado.body.quantidade, 10);
  assert.equal(criado.body.classificacao, 'NOVO');
  const id = criado.body.id;
  assert.equal((await executar(materiais.listarMateriais)).body.length, 1);
  assert.equal((await executar(materiais.buscarMaterial, { id: String(id) })).body.nome, 'Cabo de rede');
  const editado = await executar(materiais.atualizarMaterial, { id: String(id), body: { nome: 'Cabo UTP' } });
  assert.equal(editado.body.nome, 'Cabo UTP');
  assert.equal((await executar(materiais.excluirMaterial, { id: String(id) })).code, 204);
  assert.equal((await executar(materiais.buscarMaterial, { id: String(id) })).code, 404);
});

test('valida nome, classificacao, quantidade e id', async () => {
  const casos = [
    { nome: '', classificacao: 'NOVO' },
    { nome: 'Roteador', classificacao: 'INVÁLIDO' },
    { nome: 'Roteador', classificacao: 'NOVO', quantidade: -2 },
    { nome: 'Roteador', classificacao: 'NOVO', quantidade: '10' },
    { nome: 'Roteador', classificacao: 'NOVO', aptoReutilizacao: true },
  ];
  for (const body of casos) assert.equal((await executar(materiais.cadastrarMaterial, { body })).code, 400);
  assert.equal((await executar(materiais.buscarMaterial, { id: '-2' })).code, 400);
});

test('entrada acrescenta saldo; alteração recalcula; exclusão reverte', async () => {
  const criado = await executar(materiais.cadastrarMaterial, { body: { nome: 'Roteador', quantidade: 10, classificacao: 'NOVO' } });
  const materialId = criado.body.id;
  const nova = await executar(entradas.cadastrarEntrada, { body: { materialId, quantidade: 4, observacao: 'Compra' } });
  assert.equal(nova.code, 201);
  assert.equal((await executar(materiais.buscarMaterial, { id: String(materialId) })).body.quantidade, 14);
  assert.equal((await executar(entradas.listarEntradas)).body.length, 1);
  assert.equal((await executar(entradas.buscarEntrada, { id: String(nova.body.id) })).body.quantidade, 4);
  const atualizada = await executar(entradas.atualizarEntrada, { id: String(nova.body.id), body: { quantidade: 2 } });
  assert.equal(atualizada.code, 200);
  assert.equal((await executar(materiais.buscarMaterial, { id: String(materialId) })).body.quantidade, 12);
  assert.equal((await executar(materiais.excluirMaterial, { id: String(materialId) })).code, 409);
  assert.equal((await executar(materiais.atualizarMaterial, { id: String(materialId), body: { quantidade: 99 } })).code, 409);
  assert.equal((await executar(entradas.excluirEntrada, { id: String(nova.body.id) })).code, 204);
  assert.equal((await executar(materiais.buscarMaterial, { id: String(materialId) })).body.quantidade, 10);
});

test('entrada rejeita quantidade zero, material ausente e saldo negativo na correção', async () => {
  assert.equal((await executar(entradas.cadastrarEntrada, { body: { materialId: 888, quantidade: 3 } })).code, 404);
  assert.equal((await executar(entradas.cadastrarEntrada, { body: { materialId: 888, quantidade: 0 } })).code, 400);
  const criado = await executar(materiais.cadastrarMaterial, { body: { nome: 'Conector', quantidade: 0, classificacao: 'NOVO' } });
  const materialId = criado.body.id;
  const ent = await executar(entradas.cadastrarEntrada, { body: { materialId, quantidade: 5 } });
  // Simula 4 unidades consumidas por uma saída criada pela parte 5.
  dados.materiais.get(materialId).quantidade = 1;
  const erro = await executar(entradas.excluirEntrada, { id: String(ent.body.id) });
  assert.equal(erro.code, 409);
  assert.equal(dados.materiais.get(materialId).quantidade, 1);
  assert.ok(dados.entradas.get(ent.body.id));
});

test('saída reduz o estoque; edição recalcula; exclusão devolve unidades', async () => {
  const material = await executar(materiais.cadastrarMaterial, { body: { nome: 'Roteador', quantidade: 10, classificacao: 'NOVO' } });
  const materialId = material.body.id;
  const nova = await executar(saidas.cadastrarSaida, { body: { materialId, quantidade: 4, observacao: 'Instalação' } });
  assert.equal(nova.code, 201);
  assert.equal((await executar(materiais.buscarMaterial, { id: String(materialId) })).body.quantidade, 6);
  assert.equal((await executar(saidas.listarSaidas)).body.length, 1);
  const editada = await executar(saidas.atualizarSaida, { id: String(nova.body.id), body: { quantidade: 2 } });
  assert.equal(editada.code, 200);
  assert.equal((await executar(materiais.buscarMaterial, { id: String(materialId) })).body.quantidade, 8);
  assert.equal((await executar(saidas.excluirSaida, { id: String(nova.body.id) })).code, 204);
  assert.equal((await executar(materiais.buscarMaterial, { id: String(materialId) })).body.quantidade, 10);
});

test('saída impede estoque insuficiente e permite trocar o material vinculado', async () => {
  const m1 = await executar(materiais.cadastrarMaterial, { body: { nome: 'ONU', quantidade: 3, classificacao: 'NOVO' } });
  const m2 = await executar(materiais.cadastrarMaterial, { body: { nome: 'Roteador', quantidade: 8, classificacao: 'NOVO' } });
  assert.equal((await executar(saidas.cadastrarSaida, { body: { materialId: m1.body.id, quantidade: 4 } })).code, 409);
  const saida = await executar(saidas.cadastrarSaida, { body: { materialId: m1.body.id, quantidade: 2 } });
  const alterada = await executar(saidas.atualizarSaida, { id: String(saida.body.id), body: { materialId: m2.body.id, quantidade: 5 } });
  assert.equal(alterada.code, 200);
  assert.equal(dados.materiais.get(m1.body.id).quantidade, 3);
  assert.equal(dados.materiais.get(m2.body.id).quantidade, 3);
  assert.equal((await executar(materiais.excluirMaterial, { id: String(m2.body.id) })).code, 409);
});

test('saída valida campos, quantidade e material inexistente', async () => {
  assert.equal((await executar(saidas.cadastrarSaida, { body: { materialId: 999, quantidade: 1 } })).code, 404);
  assert.equal((await executar(saidas.cadastrarSaida, { body: { materialId: 1, quantidade: 0 } })).code, 400);
  assert.equal((await executar(saidas.cadastrarSaida, { body: { materialId: 1, quantidade: '2' } })).code, 400);
  assert.equal((await executar(saidas.buscarSaida, { id: '-1' })).code, 400);
});

test('JWT bloqueia token ausente/expirado e aceita HS256 válido', () => {
  process.env.JWT_SECRET = 'senha-de-testes-que-nao-deve-ser-usada-em-producao';
  function gerarToken(exp) {
    const header = Buffer.from(JSON.stringify({ typ: 'JWT', alg: 'HS256' })).toString('base64url');
    const payload = Buffer.from(JSON.stringify({ sub: '42', exp })).toString('base64url');
    const prefix = `${header}.${payload}`;
    return `${prefix}.${crypto.createHmac('sha256', process.env.JWT_SECRET).update(prefix).digest('base64url')}`;
  }
  const ausente = resposta();
  auth({ headers: {} }, ausente, () => { throw new Error('passou sem token'); });
  assert.equal(ausente.code, 401);
  const vencido = resposta();
  auth({ headers: { authorization: `Bearer ${gerarToken(1000)}` } }, vencido, () => { throw new Error('token expirado passou'); });
  assert.equal(vencido.code, 401);
  let autorizado = false;
  const req = { headers: { authorization: `Bearer ${gerarToken(Math.floor(Date.now()/1000) + 3600)}` } };
  auth(req, resposta(), () => { autorizado = true; });
  assert.equal(autorizado, true);
  assert.equal(req.user.sub, '42');
});

test('atualização de entrada permite mudar o material sem perder a contabilidade', async () => {
  const m1 = await executar(materiais.cadastrarMaterial, { body: { nome: 'Fonte', quantidade: 3, classificacao: 'NOVO' } });
  const m2 = await executar(materiais.cadastrarMaterial, { body: { nome: 'Conector RJ45', quantidade: 2, classificacao: 'NOVO' } });
  const nova = await executar(entradas.cadastrarEntrada, { body: { materialId: m1.body.id, quantidade: 6 } });
  assert.equal(nova.code, 201);
  const atualizada = await executar(entradas.atualizarEntrada, {
    id: String(nova.body.id), body: { materialId: m2.body.id, quantidade: 4 },
  });
  assert.equal(atualizada.code, 200);
  assert.equal(dados.materiais.get(m1.body.id).quantidade, 3);
  assert.equal(dados.materiais.get(m2.body.id).quantidade, 6);
});
