const express = require('express');
const cors = require('cors');
const conversionRoutes = require('./routes/conversion');
const errorHandler = require('./middlewares/errorHandler');
const config = require('./config/env');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');
const app = express();

// Middleware de parsing JSON
app.use(express.json());

// CORS — permite que front-ends consumam a API
app.use(cors());

// Health check global (acessível também na raiz)
app.get('/', (_req, res) => {
  res.json({
    service: 'currency-conversion-service',
    version: '1.0.0',
    status: 'up',
    endpoints: {
      convert: 'GET /convert?from=USD&to=BRL&amount=100',
      rates: 'GET /rates',
      health: 'GET /health',
    },
  });
});

const openapiDocument = YAML.load(path.join(__dirname, '..', 'docs', 'openapi.yaml'));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiDocument));

// Rotas da API
app.use(conversionRoutes);

// Middleware de tratamento de erros (deve ser o último a ser registrado)
app.use(errorHandler);

// Inicia o servidor
const port = config.port;
app.listen(port, () => {
  console.log(`Currency Conversion Service rodando na porta ${port}`);
  console.log(`Health check: http://localhost:${port}/health`);
  console.log(`Exemplo de conversão: http://localhost:${port}/convert?from=USD&to=BRL&amount=100`);
});

module.exports = app;
