module.exports = function requireManager(req, res, next) {
  if (req.user?.perfil !== 'GERENTE') {
    return res.status(403).json({ erro: 'Apenas usuários gerentes podem alterar o estoque.' });
  }
  return next();
};
