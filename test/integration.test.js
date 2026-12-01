const request = require('supertest');
const app = require('../src/index');

describe('API de Conversão de Moeda (integração)', () => {
  test('GET /health deve retornar status up', async () => {
    const res = await request(app).get('/health');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('up');
  });

  test('GET / deve listar endpoints disponíveis', async () => {
    const res = await request(app).get('/');

    expect(res.statusCode).toBe(200);
    expect(res.body.service).toBe('currency-conversion-service');
    expect(res.body.endpoints.convert).toBeDefined();
  });

  test('GET /convert deve converter USD para BRL usando fallback (sem API externa)', async () => {
    // Como não tem rede confiável nos testes, a API externa falhará e o fallback será usado.
    const res = await request(app)
      .get('/convert?from=USD&to=BRL&amount=100');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.from).toBe('USD');
    expect(res.body.data.to).toBe('BRL');
    expect(res.body.data.amount).toBe(100);
    expect(res.body.data.source).toBe('fallback-cache');
    expect(res.body.data.convertedAmount).toBeCloseTo(100 * (1 / 5.80), 2);
    expect(res.body.data.timestamp).toBeDefined();
  });

  test('GET /convert com moedas iguais deve retornar o mesmo valor', async () => {
    const res = await request(app)
      .get('/convert?from=BRL&to=BRL&amount=250');

    expect(res.statusCode).toBe(200);
    expect(res.body.data.convertedAmount).toBe(250);
    expect(res.body.data.rate).toBe(1);
    expect(res.body.data.source).toBe('identity');
  });

  test('GET /convert deve retornar 400 quando parâmetros obrigatórios faltam', async () => {
    const res = await request(app)
      .get('/convert?to=BRL&amount=100'); // falta "from"

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('GET /convert deve retornar 400 quando valor é inválido', async () => {
    const res = await request(app)
      .get('/convert?from=USD&to=BRL&amount=abc');

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('GET /rates deve retornar taxas de fallback', async () => {
    const res = await request(app).get('/rates');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.base).toBeDefined();
    expect(res.body.data.rates).toBeDefined();
  });
});
