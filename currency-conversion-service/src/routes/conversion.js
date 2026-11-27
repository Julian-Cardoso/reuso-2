const express = require('express');
const ConverterService = require('../services/converter');
const ExchangeRateService = require('../services/exchangeRate');
const config = require('../config/env');

const router = express.Router();

// Instancia os serviços (poderia ser feito com um container de DI, mas
// para este microserviço a instância direta é suficiente e clara).
const exchangeRateService = new ExchangeRateService({
  apiUrl: config.exchangeApiUrl,
  fallbackRates: config.fallbackRates,
});

const converterService = new ConverterService({
  exchangeRateService,
});

/**
 * GET /convert
 * Converte um valor entre moedas.
 *
 * Query params:
 *   from   - Moeda de origem (ex: USD)
 *   to     - Moeda de destino (ex: BRL)
 *   amount - Valor a ser convertido (ex: 100)
 *
 * Exemplo: GET /convert?from=USD&to=BRL&amount=100
 */
router.get('/convert', async (req, res, next) => {
  try {
    const { from, to, amount } = req.query;

    const result = await converterService.convert(from, to, amount);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /rates
 * Retorna as taxas de fallback disponíveis (cache estático) e a moeda base.
 */
router.get('/rates', (_req, res) => {
  return res.status(200).json({
    success: true,
    data: {
      base: config.baseCurrency,
      rates: config.fallbackRates,
      note: 'Taxas de fallback (cache estático). Use /convert para obter taxa da API externa com fallback.',
    },
  });
});

/**
 * GET /health
 * Health check simples do serviço.
 */
router.get('/health', (_req, res) => {
  return res.status(200).json({
    success: true,
    status: 'up',
    service: 'currency-conversion-service',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
