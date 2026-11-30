const prisma = require('../database/prisma');
const { HttpError, responderErro } = require('../utils/httpError');
const { idPositivo } = require('../utils/validacoes');
const { validar } = require('../utils/validacoesExtras');
const { alterarSaldo, trocarSaldo } = require('../utils/saldo');
const incluir = { material: { select: { id: true, nome: true, classificacao: true } } };
const contribuicao = r => ({ materialId: r.materialId, delta: r.aptoReutilizacao ? r.quantidade : 0 });
async function conferirClassificacao(tx, id) {
  const m = await tx.material.findUnique({ where: { id } });
  if (!m) throw new HttpError(404, 'Material não encontrado.');
  if (m.classificacao !== 'DEVOLVIDO_COMODATO') throw new HttpError(400, 'A devolução exige material classificado como DEVOLVIDO_COMODATO.');
}
async function listar(req,res) { try { res.json(await prisma.devolucaoComodato.findMany({ orderBy:{id:'asc'},include:incluir })); } catch(e){responderErro(res,e,'listar devoluções');} }
async function buscar(req,res) { try {const r=await prisma.devolucaoComodato.findUnique({where:{id:idPositivo(req.params.id)},include:incluir});if(!r)throw new HttpError(404,'Devolução não encontrada.');res.json(r);}catch(e){responderErro(res,e,'buscar devolução');} }
async function criar(req,res) {try {
 const data=validar(req.body,'devolucao');
 const r=await prisma.$transaction(async tx=>{await conferirClassificacao(tx,data.materialId);await alterarSaldo(tx,data.materialId,data.aptoReutilizacao?data.quantidade:0);return tx.devolucaoComodato.create({data,include:incluir});});
 res.status(201).json(r);
}catch(e){responderErro(res,e,'criar devolução');}}
async function atualizar(req,res) {try {
 const id=idPositivo(req.params.id), changes=validar(req.body,'devolucao',true);
 const r=await prisma.$transaction(async tx=>{
  const old=await tx.devolucaoComodato.findUnique({where:{id}});if(!old)throw new HttpError(404,'Devolução não encontrada.');
  const next={...old,...changes};await conferirClassificacao(tx,next.materialId);
  await trocarSaldo(tx,contribuicao(old),contribuicao(next));
  return tx.devolucaoComodato.update({where:{id},data:changes,include:incluir});
 });res.json(r);
}catch(e){responderErro(res,e,'atualizar devolução');}}
async function excluir(req,res) {try {
 const id=idPositivo(req.params.id);
 await prisma.$transaction(async tx=>{const old=await tx.devolucaoComodato.findUnique({where:{id}});if(!old)throw new HttpError(404,'Devolução não encontrada.');await alterarSaldo(tx,old.materialId,-contribuicao(old).delta);await tx.devolucaoComodato.delete({where:{id}});});
 res.status(204).send();
}catch(e){responderErro(res,e,'excluir devolução');}}
module.exports={listar,buscar,criar,atualizar,excluir};
