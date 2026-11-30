class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

function responderErro(res, error, contexto) {
  if (error instanceof HttpError) {
    return res.status(error.status).json({ erro: error.message });
  }
  if (error && error.code === 'P2002') {
    return res.status(409).json({ erro: 'Este registro já existe.' });
  }
  if (error && error.code === 'P2025') {
    return res.status(404).json({ erro: 'Registro não encontrado.' });
  }
  if (error && (error.code === 'P2003' || error.code === 'P2014')) {
    return res.status(409).json({ erro: 'Registro vinculado a outros dados; exclusão não permitida.' });
  }
  console.error(`[NetStock] ${contexto}:`, error);
  return res.status(500).json({ erro: 'Erro interno ao processar a solicitação.' });
}

module.exports = { HttpError, responderErro };
