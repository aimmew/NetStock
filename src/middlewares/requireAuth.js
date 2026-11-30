// Integrável com o login da parte 3: verifica JWT HS256 com o MESMO JWT_SECRET.
// Não implementa cadastro/login/recuperação de senha: essa é a parte de outra colega.
const crypto = require('node:crypto');

function parseToken(token, secret) {
  const partes = token.split('.');
  if (partes.length !== 3 || partes.some(part => !part)) return null;
  try {
    const header = JSON.parse(Buffer.from(partes[0], 'base64url').toString('utf8'));
    if (header.alg !== 'HS256') return null;
    const assinatura = Buffer.from(partes[2], 'base64url');
    const esperado = crypto.createHmac('sha256', secret)
      .update(`${partes[0]}.${partes[1]}`).digest();
    if (assinatura.length !== esperado.length || !crypto.timingSafeEqual(assinatura, esperado)) return null;
    const payload = JSON.parse(Buffer.from(partes[1], 'base64url').toString('utf8'));
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
    const agora = Math.floor(Date.now() / 1000);
    if (!Number.isInteger(payload.exp) || payload.exp <= agora) return null;
    if (payload.nbf !== undefined && (!Number.isInteger(payload.nbf) || payload.nbf > agora)) return null;
    if (payload.sub == null && payload.id == null && payload.userId == null && payload.usuarioId == null) return null;
    return payload;
  } catch { return null; }
}

function requireAuth(req, res, next) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return res.status(500).json({ erro: 'JWT_SECRET não configurado no servidor.' });
  }
  const header = req.headers?.authorization || '';
  const match = /^Bearer\s+(\S+)$/i.exec(header);
  if (!match) return res.status(401).json({ erro: 'Token de acesso ausente ou inválido.' });
  const user = parseToken(match[1], secret);
  if (!user) return res.status(401).json({ erro: 'Token de acesso ausente, inválido ou expirado.' });
  req.user = user;
  next();
}

module.exports = requireAuth;
