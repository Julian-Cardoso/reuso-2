const dotenv = require('dotenv');

// Carrega variáveis de ambiente do arquivo .env (se existir)
dotenv.config();

module.exports = {
  port: parseInt(process.env.PORT, 10) || 3000,
  exchangeApiUrl: process.env.EXCHANGE_API_URL || 'https://api.exchangerate.host/latest',
  fallbackRates: JSON.parse(process.env.FALLBACK_RATES || '{"USD":5.80,"EUR":6.30,"BRL":1.00,"GBP":7.40,"JPY":0.039}'),
  baseCurrency: process.env.BASE_CURRENCY || 'BRL',
};
