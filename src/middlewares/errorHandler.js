/** 
 * Middleware centralizado de tratamento de erros.
 * Padroniza o formato de resposta de erro para a API REST.
 */
const { AppError } = require('../errors/AppError')

function errorHandler(err, _req, res, _next) {
  console.error('[ERROR]', new Date().toISOString(), err.message);

  if(err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
      },
    });
  }

  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Erro interno do servidor',
    },
  });
}

module.exports = errorHandler;
