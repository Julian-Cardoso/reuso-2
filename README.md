# 💱 Currency Conversion Service

Microserviço reutilizável de conversão de moeda desenvolvido com **Node.js** e **Express**, como parte do Trabalho 2 da disciplina **QXD0068 – Reuso de Software** (UFC Campus Quixadá).

O serviço expõe uma API REST documentada, permite converter valores entre moedas diferentes, e aplica o padrão de resiliência **Retry com Backoff Exponencial + Fallback** para continuar funcionando mesmo quando a fonte externa de taxas de câmbio estiver indisponível.

---

## Sumário

- [Funcionalidades](#funcionalidades)
- [Padrão de Resiliência Aplicado](#padrão-de-resiliência-aplicado)
- [Stack Tecnológica](#stack-tecnológica)
- [Estrutura do Projeto](#estrutura-do-projeto)
- [Pré-requisitos](#pré-requisitos)
- [Instalação e Execução](#instalação-e-execução)
- [Variáveis de Ambiente](#variáveis-de-ambiente)
- [Documentação da API](#documentação-da-api)
- [Padronização de Erros](#padronização-de-erros)
- [Exemplos de Uso / Integração](#exemplos-de-uso--integração)
- [Testes Automatizados](#testes-automatizados)
- [Padrões de Reuso Aplicados](#padrões-de-reuso-aplicados)
- [Como Reutilizar em Outro Sistema](#como-reutilizar-em-outro-sistema)
- [Licença](#licença)

---

## Funcionalidades

| Endpoint | Método | Descrição |
| ---------- | -------- | ----------- |
| `GET /convert?from=USD&to=BRL&amount=100` | GET | Converte um valor entre moedas |
| `GET /rates` | GET | Lista taxas de fallback (cache estático) disponíveis |
| `GET /health` | GET | Health check do serviço |
| `GET /` | GET | Informações gerais e lista de endpoints |
| `GET /docs` | GET | Documentação interativa (Swagger UI) |

---

## Padrão de Resiliência Aplicado

O serviço implementa **Retry com Backoff Exponencial** combinado com **Fallback**:

1. **Tentativa na API externa**: Ao receber uma requisição de conversão, o serviço tenta consultar uma API externa de taxas de câmbio (ex: `exchangerate.host`).
2. **Retry com backoff exponencial**: Se a chamada externa falhar, o serviço retry automaticamente até 3 vezes, com esperas crescentes entre tentativas (1s → 2s → 4s).
3. **Fallback (cache estático)**: Se todas as tentativas externas falharem, o serviço usa taxas armazenadas localmente (variável de ambiente `FALLBACK_RATES`) para não deixar o cliente sem resposta.
4. **Taxa de identidade**: Se a moeda de origem for igual à de destino, a taxa é 1 sem consulta externa.

Isso garante **alta disponibilidade** e **reuso seguro** em outros sistemas, mesmo sob instabilidades de rede.

---

## Stack Tecnológica

| Camada | Tecnologia |
| -------- | ------------ |
| Runtime | Node.js (v18+) |
| Framework Web | Express |
| Cliente HTTP | Axios |
| Variáveis de Ambiente | dotenv |
| Testes | Jest + Supertest |
| Documentação da API | OpenAPI 3 (`docs/openapi.yaml`) + Swagger UI (`swagger-ui-express`, `yamljs`) |
| Documentação geral | README (este arquivo) |

---

## Estrutura do Projeto

```
src/
├── index.js                 # Entrypoint (Express + Swagger UI)
├── config/
│   └── env.js               # Variáveis de ambiente
├── errors/
│   └── AppError.js          # Hierarquia de erros (status HTTP + code)
├── routes/
│   └── conversion.js        # Rotas da API REST
├── services/
│   ├── exchangeRate.js      # Taxa de câmbio (Retry + Fallback)
│   └── converter.js         # Lógica de conversão e validações
└── middlewares/
    └── errorHandler.js      # Tratamento centralizado de erros
docs/
└── openapi.yaml             # Especificação OpenAPI 3
test/
├── converter.test.js
├── exchangeRate.test.js
└── integration.test.js
frontend/
└── index.html
.env.example                 # Exemplo de variáveis de ambiente
.gitignore
package.json
README.md
RELATORIO_TECNICO.md
RELATORIO_TECNICO.pdf
```

---

## Pré-requisitos

- [Node.js](https://nodejs.org/) v18 ou superior instalado
- [npm](https://www.npmjs.com/) (vem com o Node.js)

---

## Instalação e Execução

### 1. Clone o repositório

```bash
git clone https://github.com/Julian-Cardoso/reuso-2.git
cd reuso-2

A documentação interativa (Swagger) fica em **http://localhost:3000/docs**
```

### 2. Instale as dependências

```bash
npm install
```

### 3. Configure as variáveis de ambiente

Copie o arquivo de exemplo:

```bash
copy .env.example .env     # Windows (PowerShell: Copy-Item .env.example .env)
# ou
cp .env.example .env       # Linux/Mac
```

Edite o arquivo `.env` conforme necessário. O exemplo já vem com valores funcionais:

```
PORT=3000
EXCHANGE_API_URL=https://api.exchangerate.host/latest
FALLBACK_RATES={"USD":5.80,"EUR":6.30,"BRL":1.00,"GBP":7.40,"JPY":0.039}
BASE_CURRENCY=BRL
```

### 4. Inicie o serviço

```bash
# Produção
npm start

# Desenvolvimento
npm run dev
```

O serviço estará disponível em: **<http://localhost:3000>**

---

## ⚙️ Variáveis de Ambiente

| Variável | Descrição | Padrão |
| ---------- | ----------- | -------- |
| `PORT` | Porta na qual o serviço escuta | `3000` |
| `EXCHANGE_API_URL` | URL da API externa de taxas de câmbio | `https://api.exchangerate.host/latest` |
| `FALLBACK_RATES` | Taxas estáticas de fallback em JSON | `{"USD":5.80,...}` |
| `BASE_CURRENCY` | Moeda base para cálculos indiretos | `BRL` |

---

## 📖 Documentação da API

### GET /convert

Converte um valor entre moedas.

**Query Params:**

| Parâmetro | Tipo | Obrigatório | Descrição |
| ----------- | ------ | ------------- | ----------- |
| `from` | string | Sim | Moeda de origem, 3 letras (ex: `USD`) |
| `to` | string | Sim | Moeda de destino, 3 letras (ex: `BRL`) |
| `amount` | number | Sim | Valor a ser convertido (ex: `100`) |

**Exemplo de requisição:**

```http
GET /convert?from=USD&to=BRL&amount=100
```

**Resposta de sucesso (200):**

```json
{
  "success": true,
  "data": {
    "from": "USD",
    "to": "BRL",
    "amount": 100,
    "convertedAmount": 580.00,
    "rate": 5.80,
    "source": "external-api",
    "timestamp": "2026-11-27T10:00:00.000Z"
  }
}
```

Campo `source` pode ser:

- `external-api`: taxa obtida da API externa
- `fallback-cache`: taxa obtida do cache estático (fallback)
- `identity`: moedas iguais, taxa = 1

**Resposta de erro (400):**

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Moedas de origem e destino são obrigatórias"
  }
}
```

### GET /rates

Retorna as taxas de fallback (cache estático) e a moeda base configurada.

### GET /health

Retorna o status do serviço (útil para load balancers e monitoramento).
A especificação completa está em docs/openapi.yaml e pode ser explorada em /docs.

---

## Padronização de Erros

Todo erro da API segue o mesmo formato. Quem consome o serviço deve tratar o campo `code`
(estável), e não o texto de `message`.

```json
{
  "success": false,
  "error": { "code": "VALIDATION_ERROR", "message": "Valor inválido para conversão" }
}
```

| HTTP | `code` | Quando acontece |
| ------ | -------- | ----------------- |
| 400 | `VALIDATION_ERROR` | Parâmetro ausente ou inválido |
| 502 | `EXTERNAL_SERVICE_UNAVAILABLE` | API externa indisponível e sem taxa de fallback para o par |
| 500 | `INTERNAL_SERVER_ERROR` | Erro inesperado (detalhes internos não são expostos) |

Internamente, cada erro é uma classe que herda de `AppError` (`src/errors/AppError.js`) e carrega
`statusCode` e `code`. O `errorHandler` só lê esses campos. Para criar um erro novo, basta herdar de `AppError`.

### Regras de validação da conversão

- `from` e `to` são obrigatórios e devem ter exatamente 3 letras (ex: `USD`). Minúsculas são aceitas.
- `amount` deve ser numérico e não negativo.
- As taxas de fallback são o valor de 1 unidade da moeda na moeda base: com `USD=5.80` e `BRL=1.00`,
  1 USD = 5.80 BRL, e a taxa de A para B é `valor(A) / valor(B)`.

## Exemplos de Uso / Integração

### com cURL

```bash
# Converter 100 USD para BRL
curl "http://localhost:3000/convert?from=USD&to=BRL&amount=100"

# Converter 50 EUR para USD
curl "http://localhost:3000/convert?from=EUR&to=USD&amount=50"

# Health check
curl "http://localhost:3000/health"
```

### com JavaScript (fetch)

```javascript
async function converter(from, to, amount) {
  const response = await fetch(
    `http://localhost:3000/convert?from=${from}&to=${to}&amount=${amount}`
  );
  const data = await response.json();
  return data.data;
}

const resultado = await converter('USD', 'BRL', 100);
console.log(`${resultado.amount} ${resultado.from} = ${resultado.convertedAmount} ${resultado.to}`);
```

### com Node.js (axios)

```javascript
const axios = require('axios');

async function converter(from, to, amount) {
  const { data } = await axios.get(
    `http://localhost:3000/convert`,
    { params: { from, to, amount } }
  );
  return data.data;
}
```

## Testes Automatizados

O projeto inclui testes unitários e de integração usando **Jest** e **Supertest**.

### Executar todos os testes

```bash
npm test
```

### Executar uma única vez (modo CI)

```bash
npm run test:ci
```

### O que está testado

- Conversão com sucesso (taxa externa e fallback)
- Moedas iguais (taxa de identidade)
- Validação de parâmetros obrigatórios
- Valor inválido (não numérico ou negativo)
- Arredondamento para 2 casas decimais
- Endpoints `/health`, `/rates` e `/convert`
- Códigos de erro HTTP (400, 502)
- Taxa de fallback na direção correta (1 USD = 5.80 BRL)
- Validação do código de moeda (3 letras)
- Validação do valor a ser convertido

---

## Padrões de Reuso Aplicados

| Padrão | Onde é aplicado | Benefício |
| -------- | ---------------- | ----------- |
| **Retry com Backoff Exponencial** | `src/services/exchangeRate.js` | Resiliência contra falhas transitórias da API externa |
| **Fallback / Cache estático** | `src/services/exchangeRate.js` | Serviço continua operando mesmo sem acesso externo |
| **Separação de camadas** (Controller/Service/Config) | `src/routes/`, `src/services/`, `src/config/` | Baixo acoplamento, fácil manutenção e teste |
| **API REST genérica** | `src/routes/conversion.js` | Pode ser consumido por qualquer linguagem/plataforma |
| **Tratamento centralizado de erros** | `src/middlewares/errorHandler.js` | Respostas padronizadas e previsíveis |
| **Variáveis de ambiente externas** | `src/config/env.js` + `.env` | Configurável sem alterar código (variabilidade) |
| **Injeção simples de dependência** | `src/routes/conversion.js` | Fácil de substituir por mocks em testes |
| **Hierarquia de erros com código estável** | `src/errors/AppError.js` | Consumidor trata o `code`; novos erros por herança (extensibilidade) |
| **Contrato de API documentado (OpenAPI)** | `docs/openapi.yaml`, `/docs` | Integração simples por quem consome o serviço |

---

## Como Reutilizar em Outro Sistema

Este microserviço foi projetado para ser consumido por **qualquer outro sistema** que precise de conversão de moeda, por exemplo:

- **E-commerce**: exibir preços de produtos na moeda local do cliente
- **Sistema financeiro**: converter valores de transações internacionais
- **Aplicativo de viagens**: converter orçamentos entre moedas

### Exemplo de integração em um front-end React

```jsx
function PriceDisplay({ usdAmount }) {
  const [brlPrice, setBrlPrice] = useState(null);

  useEffect(() => {
    fetch(`http://localhost:3000/convert?from=USD&to=BRL&amount=${usdAmount}`)
      .then((r) => r.json())
      .then((data) => setBrlPrice(data.data.convertedAmount));
  }, [usdAmount]);

  return <div>R$ {brlPrice}</div>;
}
```

### Implantação como serviço independente

O serviço pode ser implantado em qualquer ambiente que suporte Node.js (Docker, Heroku, Railway, VPS, etc.) e consumido por múltiplas aplicações, cumprindo o princípio de **reuso de software**.

**Desenvolvido por:** Julian e Daniel
**Disciplina:** Reuso de Software  
**Instituição:** Universidade Federal do Ceará – Campus Quixadá  
