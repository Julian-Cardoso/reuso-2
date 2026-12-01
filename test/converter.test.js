const ConverterService = require('../src/services/converter');
const ExchangeRateService = require('../src/services/exchangeRate');

describe('ConverterService', () => {
  const mockExchangeRateService = {
    getRate: jest.fn(),
  };

  let converter;

  beforeEach(() => {
    jest.clearAllMocks();
    converter = new ConverterService({ exchangeRateService: mockExchangeRateService });
  });

  test('deve converter valor com sucesso usando taxa do serviço de câmbio', async () => {
    mockExchangeRateService.getRate.mockResolvedValue({ rate: 5.80, source: 'external-api' });

    const result = await converter.convert('USD', 'BRL', 100);

    expect(mockExchangeRateService.getRate).toHaveBeenCalledWith('USD', 'BRL');
    expect(result).toEqual({
      from: 'USD',
      to: 'BRL',
      amount: 100,
      convertedAmount: 580,
      rate: 5.80,
      source: 'external-api',
      timestamp: expect.any(String),
    });
  });

  test('deve converter quando moedas são iguais (taxa de identidade)', async () => {
    // ExchangeRateService real retorna rate=1 quando from === to
    const realExchangeRate = new ExchangeRateService({
      apiUrl: 'https://api.exchangerate.host/latest',
      fallbackRates: { USD: 5.80, BRL: 1.00 },
    });

    const converterReal = new ConverterService({ exchangeRateService: realExchangeRate });

    const result = await converterReal.convert('BRL', 'BRL', 100);

    expect(result.rate).toBe(1);
    expect(result.convertedAmount).toBe(100);
    expect(result.source).toBe('identity');
  });

  test('deve lançar erro quando moeda de origem não é informada', async () => {
    await expect(converter.convert('', 'BRL', 100)).rejects.toThrow(
      'Moedas de origem e destino são obrigatórias'
    );
  });

  // ! teste substituído por um mais robusto
  // test('deve lançar erro quando valor é inválido', async () => {
  //   await expect(converter.convert('USD', 'BRL', 'abc')).rejects.toThrow(
  //     'Valor inválido para conversão'
  //   );
  //   await expect(converter.convert('USD', 'BRL', -10)).rejects.toThrow(
  //     'Valor inválido para conversão'
  //   );
  // });

  test('deve arredondar o resultado para 2 casas decimais', async () => {
    mockExchangeRateService.getRate.mockResolvedValue({ rate: 3.3333, source: 'fallback-cache' });

    const result = await converter.convert('USD', 'BRL', 10);

    expect(result.convertedAmount).toBe(33.33);
  });

  test('deve rejeitar código de moeda fora do padrão de 3 letras', async () => {
    await expect(converter.convert('US', 'BRL', 100)).rejects.toThrow('Código de moeda inválido');
    await expect(converter.convert('USD', 'DOLAR', 100)).rejects.toThrow('Código de moeda inválido');
  });

  test('deve aceitar moedas em minúsculas', async () => {
    mockExchangeRateService.getRate.mockResolvedValue({ rate: 5, source: 'external-api' });

    const result = await converter.convert('usd', 'brl', 10);

    expect(result.from).toBe('USD');
    expect(result.to).toBe('BRL');
  });

  test('deve rejeitar valores infinitos ou vazios', async () => {
    await expect(converter.convert('USD', 'BRL', Infinity)).rejects.toThrow('O valor precisa ser finito e diferente de vazio');
    await expect(converter.convert('USD', 'BRL', NaN)).rejects.toThrow('O valor precisa ser finito e diferente de vazio');
    await expect(converter.convert('USD', 'BRL', )).rejects.toThrow('O valor precisa ser finito e diferente de vazio');
    await expect(converter.convert('USD', 'BRL', 'abc')).rejects.toThrow('O valor precisa ser finito e diferente de vazio');
  });

  test('deve rejeitar número maior que 1000000', async () => {
    await expect(converter.convert('USD', 'BRL', 100000000)).rejects.toThrow('O valor precisa ser menor ou igual a 100000');
    await expect(converter.convert('USD', 'BRL', -10)).rejects.toThrow('O valor precisa ser menor ou igual a 100000');
  })
});
