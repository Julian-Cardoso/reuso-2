/**
 * Middleware centralizado de tratamento de erros.
 *
 * Padroniza o formato de resposta de erro para a API REST.
 */
function errorHandler(err, _req, res, _next) {
  console.error('[ERROR]', new Date().toISOString(), err.message);

  // Erros de validação / negócio (400)
  if (
    err.message.includes('obrigatórias') ||
    err.message.includes('inválido')
  ) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: err.message,
      },
    });
  }

  // Erros de serviço externo indisponível (502)
  if (
    err.message.includes('API externa indisponível') ||
    err.message.includes('Não foi possível obter taxa')
  ) {
    return res.status(502).json({
      success: false,
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: err.message,
      },
    });
  }

  // Erro genérico (500)
  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Erro interno do servidor',
    },
  });
}

module.exports = errorHandler;
