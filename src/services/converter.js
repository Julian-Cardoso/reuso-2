const { ValidationError } = require("../errors/AppError");

const CURRENCY_CODE_PATTERN = /^[A-Z]{3}$/;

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
    const numAmount = Number(amount);

    if(!Number.isFinite(numAmount) || numAmount === "") {
      throw new ValidationError('O valor precisa ser finito e diferente de vazio');
    }

    if(numAmount > 100000) {
      throw new ValidationError('O valor precisa ser menor ou igual a 100000');
    }

    if (!from || !to) {
      throw new ValidationError('Moedas de origem e destino são obrigatórias');
    }

    if (!CURRENCY_CODE_PATTERN.test(from) || !CURRENCY_CODE_PATTERN.test(to)) {
      throw new ValidationError('Código de moeda inválido. Use 3 letras (ex: USD)');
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
