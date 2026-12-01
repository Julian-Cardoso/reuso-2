const { ExternalServiceError } = require('../errors/AppError');

const axios = require('axios');

class ExchangeRateService {
  constructor({ apiUrl, fallbackRates } = {}) {
    this.apiUrl = apiUrl;
    this.fallbackRates = fallbackRates || {};
  }

  /**
   * @param {string} from - Moeda de origem 
   * @param {string} to - Moeda de destino 
   * @returns {Promise<{ rate: number, source: string }>}
   */

  async getRate(from, to) {
    from = (from || '').toUpperCase();
    to = (to || '').toUpperCase();

    // Se as moedas são iguais, taxa é 1
    if (from === to) {
      return { rate: 1, source: 'identity' };
    }

    //Tenta API externa com retry
    try {
      const rate = await this._fetchWithRetry(from, to);
      return { rate, source: 'external-api' };
    } catch (err) {
      // Fallback para taxas estáticas em cache
      const fallbackRate = this._getFallbackRate(from, to);
      if (fallbackRate !== null) {
        return { rate: fallbackRate, source: 'fallback-cache' };
      }

      throw new ExternalServiceError (`Não foi possível obter taxa de câmbio de ${from} para ${to}. ` + 'API externa indisponível e sem taxa de fallback cadastrada.')
    }
  }

  /**
   * Consulta a API externa de taxas com retry e backoff exponencial.
   *
   * @param {string} from
   * @param {string} to
   * @returns {Promise<number>}
   * @private
   */
  async _fetchWithRetry(from, to) {
    const maxRetries = 3;
    const baseDelayMs = 1000; // 1 segundo

    let lastError;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const response = await axios.get(this.apiUrl, {
          params: { base: from, symbols: to },
          timeout: 5000, // 5 segundos de timeout por requisição
        });

        const data = response.data;
        const rate = data.rates?.[to];

        if (!rate) {
          throw new Error(`Moeda ${to} não encontrada na resposta da API externa`);
        }

        return rate;
      } catch (err) {
        lastError = err;

        // Se não é a última tentativa, aguarda backoff exponencial antes de tentar novamente
        if (attempt < maxRetries) {
          const delay = baseDelayMs * Math.pow(2, attempt - 1); // 1s, 2s, 4s...
          await this._sleep(delay);
        }
      }
    }

    throw lastError;
  }

  /**
   * Obtém taxa do fallback estático (cache local).
   * Suporta conversão direta e indireta via moeda base (BRL por padrão).
   *
   * @param {string} from
   * @param {string} to
   * @returns {number|null}
   * @private
   */
  _getFallbackRate(from, to) {
    const rates = this.fallbackRates;

    // Conversão direta disponível no cache
    if (rates[from] && rates[to]) {
      return rates[from] / rates[to]; //fix: taxas = valor de 1 unidade na moeda base
    }

    return null;
  }

  /**
   * Aguarda um determinado número de milissegundos.
   *
   * @param {number} ms
   * @returns {Promise<void>}
   * @private
   */
  _sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

module.exports = ExchangeRateService;
