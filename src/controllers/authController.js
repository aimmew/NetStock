const prisma = require('../database/prisma');
const crypto = require('node:crypto');
const { HttpError, responderErro } = require('../utils/httpError');
const { hashSenha, compararSenha, assinarJWT, hashToken } = require('../utils/seguranca');
const publicos = u => ({ id: u.id, nome: u.nome, email: u.email, perfil: u.perfil });
function entrada(body, allowed) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Envie JSON com os campos exigidos.');
  for (const campo of Object.keys(body)) if (!allowed.includes(campo)) throw new HttpError(400, `Campo não permitido: ${campo}.`);
  return body;
}
function emailValido(v) {
  if (typeof v !== 'string') throw new HttpError(400, 'E-mail inválido.');
  const email = v.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'E-mail inválido.');
  return email;
}
function senhaValida(v) {
  if (typeof v !== 'string' || v.length < 8 || v.length > 128) throw new HttpError(400, 'A senha deve ter entre 8 e 128 caracteres.');
  return v;
}
async function cadastrar(req,res) {try {
  const data = entrada(req.body,['nome','email','senha']);
  if(typeof data.nome !== 'string' || data.nome.trim().length < 2 || data.nome.trim().length > 120) throw new HttpError(400,'nome deve ter de 2 a 120 caracteres.');
  const email=emailValido(data.email), senha=senhaValida(data.senha);
  if(await prisma.usuario.findUnique({where:{email}})) throw new HttpError(409,'E-mail já cadastrado.');
  // Primeira conta do banco local recebe perfil GERENTE. Demais registros são CONSULTA;
  // solicitações públicas nunca permitem escolher o próprio perfil.
  const perfil=(await prisma.usuario.count())===0?'GERENTE':'CONSULTA';
  const usuario=await prisma.usuario.create({data:{nome:data.nome.trim(),email,senhaHash:await hashSenha(senha),perfil}});
  return res.status(201).json({usuario:publicos(usuario),mensagem:'Cadastro realizado.'});
}catch(e){return responderErro(res,e,'cadastrar usuário');}}
async function entrar(req,res) {try {
  const data=entrada(req.body,['email','senha']);
  const email=emailValido(data.email);
  if(typeof data.senha!=='string') throw new HttpError(400,'senha obrigatória.');
  const usuario=await prisma.usuario.findUnique({where:{email}});
  if(!usuario || !(await compararSenha(data.senha,usuario.senhaHash))) throw new HttpError(401,'E-mail ou senha inválidos.');
  return res.json({token:assinarJWT(usuario),tokenType:'Bearer',expiresIn:3600,usuario:publicos(usuario)});
}catch(e){return responderErro(res,e,'login');}}
async function solicitarRecuperacao(req,res) {try {
  const data=entrada(req.body,['email']); const email=emailValido(data.email);
  const usuario=await prisma.usuario.findUnique({where:{email}});
  const resultado={mensagem:'Se o e-mail estiver cadastrado, um código de recuperação foi gerado.'};
  if(usuario) {
    const token=crypto.randomBytes(32).toString('hex');
    await prisma.recuperacaoSenha.create({data:{usuarioId:usuario.id,tokenHash:hashToken(token),expiresAt:new Date(Date.now()+15*60*1000)}});
    // Somente para demonstração acadêmica local, NUNCA em produção.
    if(process.env.NODE_ENV!=='production') resultado.tokenDeTeste=token;
  }
  return res.json(resultado);
}catch(e){return responderErro(res,e,'solicitar recuperação');}}
async function redefinirSenha(req,res) {try {
  const data=entrada(req.body,['token','novaSenha']);
  if(typeof data.token!=='string'|| !/^[0-9a-f]{64}$/i.test(data.token)) throw new HttpError(400,'Token de recuperação inválido.');
  const novaSenha=senhaValida(data.novaSenha);
  const hash=hashToken(data.token);
  const senhaHash=await hashSenha(novaSenha);
  await prisma.$transaction(async tx=>{
    const recuperacao=await tx.recuperacaoSenha.findUnique({where:{tokenHash:hash}});
    if(!recuperacao || recuperacao.usedAt || recuperacao.expiresAt.getTime()<=Date.now()) throw new HttpError(400,'Token inválido, expirado ou já utilizado.');
    const marcado=await tx.recuperacaoSenha.updateMany({where:{id:recuperacao.id,usedAt:null,expiresAt:{gt:new Date()}},data:{usedAt:new Date()}});
    if(!marcado.count) throw new HttpError(400,'Token inválido, expirado ou já utilizado.');
    await tx.usuario.update({where:{id:recuperacao.usuarioId},data:{senhaHash}});
    // Invalida outras solicitações pendentes do mesmo usuário.
    await tx.recuperacaoSenha.updateMany({where:{usuarioId:recuperacao.usuarioId,usedAt:null},data:{usedAt:new Date()}});
  });
  return res.json({mensagem:'Senha redefinida. Faça login com a nova senha.'});
}catch(e){return responderErro(res,e,'redefinir senha');}}
async function perfil(req,res) {try {
 const id=Number(req.user.sub);if(!Number.isSafeInteger(id)||id<1)throw new HttpError(401,'Token inválido.');
 const u=await prisma.usuario.findUnique({where:{id}});
 if(!u)throw new HttpError(401,'Usuário não encontrado.');
 return res.json({usuario:publicos(u)});
}catch(e){return responderErro(res,e,'consultar perfil');}}
module.exports={cadastrar,entrar,solicitarRecuperacao,redefinirSenha,perfil};
