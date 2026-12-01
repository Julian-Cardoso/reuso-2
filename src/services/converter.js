const { ValidationError } = require("../errors/AppError");

class ConverterService {
  constructor({ exchangeRateService } = {}) {
    this.exchangeRateService = exchangeRateService;
  }

  /**
   * @param {string} from - Moeda de origem 
   * @param {string} to - Moeda de destino
   * @param {number} amount - Valor a ser convertido
   * @returns {Promise<{ from: string, to: string, amount: number, convertedAmount: number, rate: number, source: string, timestamp: string }>}
   */
  
  async convert(from, to, amount) {
    from = (from || '').toUpperCase();
    to = (to || '').toUpperCase();
    const numAmount = parseFloat(amount);

    if (!from || !to) {
      throw new ValidationError('Moedas de origem e destino são obrigatórias');
    }

    if (isNaN(numAmount) || numAmount < 0) {
      throw new ValidationError('Valor inválido para conversão');
    }

    const { rate, source } = await this.exchangeRateService.getRate(from, to);
    const convertedAmount = parseFloat((numAmount * rate).toFixed(2));

    return {
      from,
      to,
      amount: numAmount,
      convertedAmount,
      rate,
      source,
      timestamp: new Date().toISOString(),
    };
  }
}

module.exports = ConverterService;
