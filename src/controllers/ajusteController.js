const prisma = require('../database/prisma');
const { HttpError, responderErro } = require('../utils/httpError');
const { idPositivo } = require('../utils/validacoes');
const { validar } = require('../utils/validacoesExtras');
const { alterarSaldo, trocarSaldo } = require('../utils/saldo');
const incluir={material:{select:{id:true,nome:true}}};
const contribuicao=r=>({materialId:r.materialId,delta:r.tipo==='ACRESCIMO'?r.quantidade:-r.quantidade});
async function listar(req,res){try{res.json(await prisma.ajusteEstoque.findMany({orderBy:{id:'asc'},include:incluir}));}catch(e){responderErro(res,e,'listar ajustes');}}
async function buscar(req,res){try{const r=await prisma.ajusteEstoque.findUnique({where:{id:idPositivo(req.params.id)},include:incluir});if(!r)throw new HttpError(404,'Ajuste não encontrado.');res.json(r);}catch(e){responderErro(res,e,'buscar ajuste');}}
async function criar(req,res){try{const data=validar(req.body,'ajuste');const r=await prisma.$transaction(async tx=>{await alterarSaldo(tx,data.materialId,contribuicao(data).delta);return tx.ajusteEstoque.create({data,include:incluir});});res.status(201).json(r);}catch(e){responderErro(res,e,'criar ajuste');}}
async function atualizar(req,res){try{const id=idPositivo(req.params.id),changes=validar(req.body,'ajuste',true);const r=await prisma.$transaction(async tx=>{const old=await tx.ajusteEstoque.findUnique({where:{id}});if(!old)throw new HttpError(404,'Ajuste não encontrado.');await trocarSaldo(tx,contribuicao(old),contribuicao({...old,...changes}));return tx.ajusteEstoque.update({where:{id},data:changes,include:incluir});});res.json(r);}catch(e){responderErro(res,e,'atualizar ajuste');}}
async function excluir(req,res){try{const id=idPositivo(req.params.id);await prisma.$transaction(async tx=>{const old=await tx.ajusteEstoque.findUnique({where:{id}});if(!old)throw new HttpError(404,'Ajuste não encontrado.');await alterarSaldo(tx,old.materialId,-contribuicao(old).delta);await tx.ajusteEstoque.delete({where:{id}});});res.status(204).send();}catch(e){responderErro(res,e,'excluir ajuste');}}
module.exports={listar,buscar,criar,atualizar,excluir};
