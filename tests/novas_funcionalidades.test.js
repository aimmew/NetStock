const test=require('node:test');
const assert=require('node:assert/strict');
process.env.JWT_SECRET='somente-chave-de-testes-local-longaaaaaaa-2026';
process.env.NODE_ENV='test';
const records={materials:new Map(),devol:new Map(),ajustes:new Map(),users:new Map(),reset:new Map(),ids:{material:1,devol:1,ajuste:1,user:1,reset:1}};
const copy=x=>structuredClone(x);
const fake={
 material:{
  async findUnique({where}){return copy(records.materials.get(where.id)??null);},
  async create({data}){const row={id:records.ids.material++,...data};records.materials.set(row.id,row);return copy(row);},
  async update({where,data}){const r=records.materials.get(where.id);if(!r)throw Error('notfound');
   for(const [k,v] of Object.entries(data)){if(k==='quantidade'&&typeof v==='object'){r.quantidade+=(v.increment||0)-(v.decrement||0);}else r[k]=v;}return copy(r);},
  async updateMany({where,data}){const r=records.materials.get(where.id);if(!r||r.quantidade<(where.quantidade?.gte??0))return {count:0};r.quantidade+=(data.quantidade.increment||0)-(data.quantidade.decrement||0);return {count:1};},
 },
 devolucaoComodato:{
  async findMany(){return [...records.devol.values()].map(copy);},
  async findUnique({where}){return copy(records.devol.get(where.id)??null);},
  async create({data}){const r={id:records.ids.devol++,...data};records.devol.set(r.id,r);return copy(r);},
  async update({where,data}){const r=records.devol.get(where.id);Object.assign(r,copy(data));return copy(r);},
  async delete({where}){records.devol.delete(where.id);},
 },
 ajusteEstoque:{
  async findMany(){return [...records.ajustes.values()].map(copy);},
  async findUnique({where}){return copy(records.ajustes.get(where.id)??null);},
  async create({data}){const r={id:records.ids.ajuste++,...data};records.ajustes.set(r.id,r);return copy(r);},
  async update({where,data}){const r=records.ajustes.get(where.id);Object.assign(r,copy(data));return copy(r);},
  async delete({where}){records.ajustes.delete(where.id);},
 },
 usuario:{
  async findUnique({where}){let r=where.id?records.users.get(where.id):[...records.users.values()].find(v=>v.email===where.email);return copy(r??null);},
  async count(){return records.users.size;},
  async create({data}){const r={id:records.ids.user++,...data};records.users.set(r.id,r);return copy(r);},
  async update({where,data}){const r=records.users.get(where.id);Object.assign(r,data);return copy(r);},
 },
 recuperacaoSenha:{
  async create({data}){const r={id:records.ids.reset++,...data,usedAt:null};records.reset.set(r.id,r);return copy(r);},
  async findUnique({where}){return copy([...records.reset.values()].find(r=>r.tokenHash===where.tokenHash)??null);},
  async updateMany({where,data}){let count=0;for(const r of records.reset.values()){
   if(where.id!==undefined&&r.id!==where.id)continue;
   if(where.usuarioId!==undefined&&r.usuarioId!==where.usuarioId)continue;
   if(where.usedAt===null&&r.usedAt!==null)continue;
   if(where.expiresAt?.gt&&r.expiresAt<=where.expiresAt.gt)continue;
   Object.assign(r,data);count++;
  }return {count};},
 },
 async $transaction(fn){const snap=copy(records);try{return await fn(fake);}catch(e){for(const key of Object.keys(snap))records[key]=snap[key];throw e;}},
};
const path=require.resolve('../src/database/prisma');require.cache[path]={id:path,filename:path,loaded:true,exports:fake};
const auth=require('../src/controllers/authController');
const devol=require('../src/controllers/devolucaoController');
const ajuste=require('../src/controllers/ajusteController');
const requireAuth=require('../src/middlewares/requireAuth');
const requireManager=require('../src/middlewares/requireManager');
function response(){return {code:200,body:null,status(n){this.code=n;return this;},json(x){this.body=x;return this;},send(){return this;}};}
async function call(fn,body={},id=''){const res=response();await fn({body,params:{id:String(id)}},res);return res;}
const stock=id=>records.materials.get(id).quantidade;

test('cadastro, login e recuperação de senha com token de uso único', async()=>{
 const prim=await call(auth.cadastrar,{nome:'Gerente Exemplo',email:'GERENTE@EXEMPLO.COM',senha:'senhaForte123'});
 assert.equal(prim.code,201);assert.equal(prim.body.usuario.perfil,'GERENTE');assert.equal(prim.body.usuario.senha,undefined);
 assert.ok(records.users.get(1).senhaHash.startsWith('scrypt$'));
 const repetido=await call(auth.cadastrar,{nome:'Outro Nome',email:'gerente@exemplo.com',senha:'senhaForte123'});
 assert.equal(repetido.code,409);
 const segundo=await call(auth.cadastrar,{nome:'Consultor Exemplo',email:'consulta@exemplo.com',senha:'senhaForte123',perfil:'GERENTE'});
 assert.equal(segundo.code,400);
 const consultor=await call(auth.cadastrar,{nome:'Consultor Exemplo',email:'consulta@exemplo.com',senha:'senhaForte123'});
 assert.equal(consultor.body.usuario.perfil,'CONSULTA');
 const errado=await call(auth.entrar,{email:'gerente@exemplo.com',senha:'errada'});assert.equal(errado.code,401);
 const login=await call(auth.entrar,{email:'gerente@exemplo.com',senha:'senhaForte123'});assert.equal(login.code,200);
 assert.ok(login.body.token.split('.').length===3);
 let chamado=false;
 const req={headers:{authorization:`Bearer ${login.body.token}`}};
 requireAuth(req,response(),()=>{chamado=true;});assert.equal(chamado,true);assert.equal(req.user.perfil,'GERENTE');
 const resManager=response();let managerOk=false;
 requireManager(req,resManager,()=>{managerOk=true;});assert.equal(managerOk,true);
 const login2=await call(auth.entrar,{email:'consulta@exemplo.com',senha:'senhaForte123'});
 const reqConsult={headers:{authorization:`Bearer ${login2.body.token}`}};
 requireAuth(reqConsult,response(),()=>{});
 const semAcesso=response();requireManager(reqConsult,semAcesso,()=>{throw Error('Permitiu consulta gerenciar');});assert.equal(semAcesso.code,403);
 const reset=await call(auth.solicitarRecuperacao,{email:'gerente@exemplo.com'});assert.equal(reset.code,200);
 assert.match(reset.body.tokenDeTeste,/^[0-9a-f]{64}$/);
 const redefinido=await call(auth.redefinirSenha,{token:reset.body.tokenDeTeste,novaSenha:'senhaNova2026'});assert.equal(redefinido.code,200);
 const repeticao=await call(auth.redefinirSenha,{token:reset.body.tokenDeTeste,novaSenha:'outrasenha777'});assert.equal(repeticao.code,400);
 assert.equal((await call(auth.entrar,{email:'gerente@exemplo.com',senha:'senhaForte123'})).code,401);
 assert.equal((await call(auth.entrar,{email:'gerente@exemplo.com',senha:'senhaNova2026'})).code,200);
 const desconhecido=await call(auth.solicitarRecuperacao,{email:'inexistente@exemplo.com'});assert.equal(desconhecido.code,200);assert.equal(desconhecido.body.tokenDeTeste,undefined);
});

test('CRUD de devoluções: somente aptas entram no saldo e as alterações são consistentes',async()=>{
 const mat=await fake.material.create({data:{nome:'Roteador devolvido',classificacao:'DEVOLVIDO_COMODATO',quantidade:2}});
 const novo=await fake.material.create({data:{nome:'Cabo novo',classificacao:'NOVO',quantidade:4}});
 assert.equal((await call(devol.criar,{materialId:novo.id,quantidade:2,aptoReutilizacao:true})).code,400);
 const ruim=await call(devol.criar,{materialId:mat.id,quantidade:3,aptoReutilizacao:false});assert.equal(ruim.code,201);assert.equal(stock(mat.id),2);
 const apta=await call(devol.criar,{materialId:mat.id,quantidade:5,aptoReutilizacao:true});assert.equal(apta.code,201);assert.equal(stock(mat.id),7);
 assert.equal((await call(devol.listar)).body.length,2);
 assert.equal((await call(devol.buscar,{},apta.body.id)).code,200);
 assert.equal((await call(devol.atualizar,{quantidade:3},apta.body.id)).code,200);assert.equal(stock(mat.id),5);
 assert.equal((await call(devol.excluir,{},apta.body.id)).code,204);assert.equal(stock(mat.id),2);
 assert.equal((await call(devol.buscar,{},apta.body.id)).code,404);
 assert.equal((await call(devol.criar,{materialId:mat.id,quantidade:0,aptoReutilizacao:true})).code,400);
});

test('CRUD de ajustes: baixa não deixa saldo negativo, correção e exclusão revertem',async()=>{
 const mat=await fake.material.create({data:{nome:'Conector RJ45',classificacao:'NOVO',quantidade:10}});
 assert.equal((await call(ajuste.criar,{materialId:mat.id,tipo:'REDUCAO',quantidade:11,motivo:'Contagem'})).code,409);
 const r=await call(ajuste.criar,{materialId:mat.id,tipo:'REDUCAO',quantidade:4,motivo:'Contagem física'});assert.equal(r.code,201);assert.equal(stock(mat.id),6);
 assert.equal((await call(ajuste.listar)).body.length,1);assert.equal((await call(ajuste.buscar,{},r.body.id)).code,200);
 assert.equal((await call(ajuste.atualizar,{quantidade:7},r.body.id)).code,200);assert.equal(stock(mat.id),3);
 assert.equal((await call(ajuste.atualizar,{quantidade:12},r.body.id)).code,409);assert.equal(stock(mat.id),3);
 assert.equal((await call(ajuste.excluir,{},r.body.id)).code,204);assert.equal(stock(mat.id),10);
 assert.equal((await call(ajuste.buscar,{},r.body.id)).code,404);
 assert.equal((await call(ajuste.criar,{materialId:mat.id,tipo:'ACRESCIMO',quantidade:-1,motivo:'Erro'})).code,400);
});
