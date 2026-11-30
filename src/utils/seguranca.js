const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);

async function hashSenha(senha) {
  const sal = crypto.randomBytes(16).toString('hex');
  const derivada = await scrypt(senha, sal, 64);
  return `scrypt$${sal}$${derivada.toString('hex')}`;
}
async function compararSenha(senha, armazenada) {
  try {
    const [alg, sal, hash] = armazenada.split('$');
    if (alg !== 'scrypt' || !sal || !hash) return false;
    const esperado = Buffer.from(hash, 'hex');
    const recebido = await scrypt(senha, sal, esperado.length);
    return recebido.length === esperado.length && crypto.timingSafeEqual(recebido, esperado);
  } catch { return false; }
}
function assinarJWT(usuario) {
  const secret = process.env.JWT_SECRET || '';
  if (secret.length < 32 || secret.startsWith('troque-por-')) throw new Error('Configure um JWT_SECRET aleatório com 32 caracteres ou mais.');
  const header = Buffer.from(JSON.stringify({ typ: 'JWT', alg: 'HS256' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    sub: String(usuario.id), perfil: usuario.perfil,
    iat: Math.floor(Date.now()/1000), exp: Math.floor(Date.now()/1000)+3600,
  })).toString('base64url');
  const data = `${header}.${payload}`;
  const assinatura = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  return `${data}.${assinatura}`;
}
const hashToken = token => crypto.createHash('sha256').update(token).digest('hex');
module.exports = { hashSenha, compararSenha, assinarJWT, hashToken };
