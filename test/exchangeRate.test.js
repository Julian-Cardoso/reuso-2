const ExchangeRateService = require('../src/services/exchangeRate');

describe('ExchangeRateService', () => {
  const fallbackRates = { USD: 5.80, EUR: 6.30, BRL: 1.00, GBP: 7.40 };

  test('deve retornar taxa de identidade quando moedas são iguais', async () => {
    const service = new ExchangeRateService({
      apiUrl: 'https://api.invalid.example/latest',
      fallbackRates,
    });

    const result = await service.getRate('USD', 'USD');

    expect(result.rate).toBe(1);
    expect(result.source).toBe('identity');
  });

  test('deve usar fallback quando API externa falha', async () => {
    const service = new ExchangeRateService({
      apiUrl: 'https://api.invalid.example/latest', // URL que vai falhar
      fallbackRates,
    });

    // USD -> BRL: 1.00 / 5.80 = 0.1724...
    const result = await service.getRate('USD', 'BRL');

    expect(result.source).toBe('fallback-cache');
    expect(result.rate).toBeCloseTo(5.80 / 1, 4);
  });

  test('deve lançar erro quando não há taxa nem fallback', async () => {
    const service = new ExchangeRateService({
      apiUrl: 'https://api.invalid.example/latest',
      fallbackRates: {}, // sem fallback
    });

    await expect(service.getRate('USD', 'BRL')).rejects.toThrow(
      'Não foi possível obter taxa de câmbio'
    );
  });

  test('deve calcular taxa indireta usando moedas do fallback', async () => {
    const service = new ExchangeRateService({
      apiUrl: 'https://api.invalid.example/latest',
      fallbackRates,
    });

    // EUR -> USD: 5.80 / 6.30
    const result = await service.getRate('EUR', 'USD');

    expect(result.source).toBe('fallback-cache');
    expect(result.rate).toBeCloseTo(6.30 / 5.80, 4);
  });
});
