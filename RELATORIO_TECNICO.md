# Relatório Técnico — Currency Conversion Service

**Disciplina:** QXD0068 – Reuso de Software  
**Instituição:** Universidade Federal do Ceará – Campus Quixadá  
**Professor:** Francisco Victor da Silva Pinheiro  
**Trabalho:** Trabalho 2 – Desenvolvimento de Serviço Reutilizável  
**Aluno:** Julian Cesar Pereira Cardoso (553782) e Daniel Lucas Ulisses Magalhães (554563)
**Data:** 01/11/2026

---

## Sumário

1. [Introdução](#1-introdução)  
2. [Descrição da Solução Proposta](#2-descrição-da-solução-proposta)  
3. [Arquitetura e Tecnologias Utilizadas](#3-arquitetura-e-tecnologias-utilizadas)  
4. [Padrões de Reuso Aplicados](#4-padrões-de-reuso-aplicados)  
5. [Demonstração da Reutilização](#5-demonstração-da-reutilização)  
6. [Conclusão](#6-conclusão)  
7. [Referências](#7-referências)  
8. [Anexo — Exemplos de Requisição e Resposta](#anexo---exemplos-de-requisição-e-resposta)

---

## 1. Introdução

O presente trabalho propõe o desenvolvimento de um **serviço reutilizável** na forma de um **microserviço REST**, abordagem correspondente à **Opção A** do enunciado do Trabalho 2 da disciplina QXD0068 – Reuso de Software.

O objetivo geral da disciplina é permitir que os alunos experimentem, na prática, a construção de soluções de software com alto potencial de reutilização. Nesse contexto, a escolha por um microserviço de conversão de moeda se justifica por se tratar de uma funcionalidade **clara, genérica e transversal**: praticamente qualquer sistema que lide com valores monetários (e-commerces, sistemas financeiros, aplicativos de viagens, plataformas de marketplace, entre outros) precisa, em algum momento, converter valores entre moedas diferentes.

Ao encapsular essa funcionalidade em um serviço independente, exposto por uma API REST documentada, tornamos possível que múltiplas aplicações consumam a mesma lógica de conversão sem precisar reimplementá-la, cumprindo assim o princípio central do reuso de software: **construir uma vez, reutilizar em muitos contextos**.

Além disso, o atendimento aos requisitos técnicos do trabalho inclui:

- Exposição de uma API REST documentada (requisito item 1.a.ii);
- Aplicação de pelo menos um padrão arquitetural de resiliência (requisito item 1.a.iii), neste caso o padrão **Retry com Backoff Exponencial** combinado com **Fallback**;
- Código-fonte versionado em repositório GitHub com README documentando a execução;
- Relatório técnico com mínimo de 6 páginas (este documento);
- Testes automatizados para demonstrar robustez e confiabilidade.

---

## 2. Descrição da Solução Proposta

O **Currency Conversion Service** é um microserviço que recebe uma requisição contendo moeda de origem, moeda de destino e um valor, e retorna o valor convertido com base em uma taxa de câmbio obtida de uma API externa ou, em caso de falha, de um cache estático local (fallback).

### Funcionalidade principal

O serviço expõe o endpoint `GET /convert` que aceita os seguintes parâmetros de query string:

| Parâmetro | Tipo | Obrigatório | Descrição |
| ----------- | ------ | ------------- | ----------- |
| `from` | string | Sim | Moeda de origem, 3 letras (ex: `USD`) |
| `to` | string | Sim | Moeda de destino, 3 letras (ex: `BRL`) |
| `amount` | number | Sim | Valor a ser convertido (ex: `100`) |

**Exemplo de requisição:**

```http
GET /convert?from=USD&to=BRL&amount=100
```

**Exemplo de resposta:**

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

O campo `source` indica a origem da taxa utilizada:

- `external-api`: taxa obtida da API externa de câmbio;
- `fallback-cache`: taxa obtida do cache estático local (usado quando a API externa está indisponível);
- `identity`: moedas iguais, taxa = 1 (sem necessidade de consulta externa).

### Endpoints adicionais

- `GET /health`: health check simples, retornando o status `up` do serviço. Útil para balanceadores de carga e ferramentas de monitoramento.
- `GET /rates`: retorna as taxas de fallback (cache estático) configuradas e a moeda base.
- `GET /`: informações gerais do serviço e lista de endpoints disponíveis.

### Tratamento de erros

O serviço adota respostas de erro padronizadas em JSON ({ success: false, error: { code, message } }). Os erros são representados por uma hierarquia de classes que herdam de AppError, cada uma com status HTTP e código estável: VALIDATION_ERROR (400), EXTERNAL_SERVICE_UNAVAILABLE (502) e INTERNAL_SERVER_ERROR (500). O consumidor da API deve tratar o code, e não o texto da mensagem.

---

## 3. Arquitetura e Tecnologias Utilizadas

### Arquitetura

O microserviço segue uma **arquitetura em camadas** (layered architecture) simplificada, visando baixo acoplamento, alta coesão e facilidade de manutenção e teste:

```
Camada de Apresentação (Routes)  →  Camada de Serviço (Services)  →  Camada de Configuração (Config)
```

- **Routes (`src/routes/conversion.js`)**: define os endpoints da API REST, faz o parsing dos parâmetros de entrada e delega a lógica de negócio para os serviços. É a camada de apresentação.
- **Services (`src/services/converter.js` e `src/services/exchangeRate.js`)**: contém a lógica de negócio (cálculo da conversão, obtenção da taxa de câmbio com resiliência). Não depende do framework Express, o que facilita testes unitários isolados.
- **Config (`src/config/env.js`)**: centraliza a leitura das variáveis de ambiente (porta, URL da API externa, taxas de fallback, moeda base).
- **Middlewares (`src/middlewares/errorHandler.js`)**: tratamento centralizado de erros, padronizando o formato das respostas de erro para toda a API.
- **Entrypoint (`src/index.js`)**: configura o Express, registra middlewares e rotas, e inicia o servidor HTTP.
- **Errors (`src/errors/AppError.js`)**: hierarquia de erros com status HTTP e código estável.
- **Documentação (`docs/openapi.yaml`)** especificação OpenAPI 3, servida em /docs via Swagger UI.

### Tecnologias utilizadas

| Camada | Tecnologia | Versão | Justificativa |
| -------- | ------------ | -------- | --------------- |
| Runtime | Node.js | 18+ | Plataforma leve, amplamente adotada, excelente ecossistema para APIs REST |
| Framework Web | Express | 4.18 | Minimalista, rápido de configurar, grande comunidade |
| Cliente HTTP | Axios | 1.6 | Requisições HTTP com suporte a timeout e interceptadores |
| Variáveis de Ambiente | dotenv | 16.3 | Separação de configuração e código, facilitando deploy em diferentes ambientes |
| Testes | Jest | 29.7 | Framework de testes robusto, mocks nativos, execução rápida |
| Testes de Integração | Supertest | 6.3 | Testes de endpoints HTTP sem necessidade de servidor real rodando |
| Documentação | OpenAPI 3 + swagger-ui-express + yamljs + README.md | - | Documentação de execução e uso do serviço |

### Diagrama de fluxo de conversão

```
Cliente HTTP
     │
     ▼
GET /convert?from=USD&to=BRL&amount=100
     │
     ▼
┌─────────────────┐
│ Express Route   │  ← Valida parâmetros, chama serviço
└─────────────────┘
     │
     ▼
┌─────────────────┐
│ ConverterService│  ← Orquestra conversão, calcula valor
└─────────────────┘
     │
     ▼
┌─────────────────┐
│ ExchangeRate    │  ← Obtém taxa (retry + fallback)
│ Service         │
└─────────────────┘
     │
     ├─► API externa (axios, timeout 5s)
     │     └─► Sucesso → retorna taxa
     │     └─► Falha → retry (1s, 2s)
     │           └─► Todas falharam → Fallback (cache estático)
     │
     ▼
Resposta JSON com valor convertido, taxa e fonte
```

---

## 4. Padrões de Reuso Aplicados

O trabalho exige a aplicação de padrões de reuso. O microserviço contempla os seguintes:

### 4.1 Retry com Backoff Exponencial (resiliência)

Implementado em `src/services/exchangeRate.js`. Quando a API externa de taxas de câmbio falha, o serviço tenta novamente até 3 vezes, com intervalos crescentes entre tentativas (1s → 2s → 4s). Isso lida com falhas transitórias de rede ou instabilidade momentânea do provedor externo, sem sobrecarregá-lo com requisições imediatas e repetitivas.

### 4.2 Fallback / Cache Estático

Também em `src/services/exchangeRate.js`. Se todas as tentativas de retry na API externa falharem, o serviço recorre a taxas armazenadas localmente (variável de ambiente `FALLBACK_RATES`), garantindo que a conversão ainda possa ser realizada. Isso evita que o serviço fique totalmente indisponível por causa de uma dependência externa.

### 4.3 Separação de Camadas (Controller/Service/Config)

A divisão entre rotas, serviços e configuração permite que cada camada tenha uma responsabilidade única. Isso facilita:

- A manutenção (alterar a lógica de conversão não afeta as rotas);
- A testabilidade (serviços podem ser testados isoladamente com mocks);
- A reutilização (a lógica de serviço pode ser reaproveitada em outros contextos sem o overhead do Express).

### 4.4 API REST Genérica

A API é baseada em HTTP/JSON, padrão universal, permitindo que qualquer cliente (navegador, aplicativo mobile, backend em qualquer linguagem) consuma o serviço sem depender de tecnologias específicas do lado do servidor.

### 4.5 Injeção Simples de Dependência

Os serviços são instanciados com suas dependências passadas via construtor (ex: `ConverterService` recebe `ExchangeRateService`). Isso permite substituir facilmente implementações reais por mocks em testes automatizados, como demonstrado nos arquivos de teste.

### 4.6 Configuração Externa via Variáveis de Ambiente

Todas as configurações variáveis (porta, URL da API, taxas de fallback, moeda base) são lidas de variáveis de ambiente (arquivo `.env`), conforme o requisito de variabilidade do trabalho. Isso permite configurar o serviço para diferentes ambientes (desenvolvimento, homologação, produção) sem alterar código-fonte.

### 4.7 Hieraquia de erros

`AppError` é a classe base e `ValidationError` e `ExternalServiceError` a especializam, fixando status HTTP e código. O `errorHandler` trata qualquer `AppError` de forma uniforme, sem conhecer os tipos concretos (polimorfismo). Para suportar um novo tipo de erro, basta criar uma subclasse, sem alterar o handler (princípio aberto/fechado).

### 4.8 Contrato da API documentação (OpenAPI)

A API é descrita em `docs/openapi.yaml` e exposta em `/docs` (Swagger UI). O contrato permite que outros sistemas entendam e testem o serviço sem ler o código, e que clientes sejam gerados automaticamente
---

## 5. Demonstração da Reutilização

Um dos requisitos do trabalho é demonstrar como o serviço pode ser integrado em outros contextos. Abaixo apresentamos dois cenários de reuso.

### Cenário 1: E-commerce com precificação multi-moeda

Uma loja virtual que vende produtos com preço base em USD deseja exibir o valor convertido em BRL para clientes brasileiros. Em vez de implementar a lógica de conversão internamente, o front-end ou o back-end do e-commerce consome o microserviço:

```javascript
// Exemplo de integração em Node.js com axios
const axios = require('axios');

async function getPriceInBRL(usdPrice) {
  const { data } = await axios.get(
    'http://localhost:3000/convert',
    { params: { from: 'USD', to: 'BRL', amount: usdPrice } }
  );
  return data.data.convertedAmount; // valor em BRL
}

// Uso
const brlPrice = await getPriceInBRL(100); // retorna ~580.00
```

### Cenário 2: Aplicativo de controle de finanças pessoais

Um aplicativo que permite ao usuário registrar gastos em diferentes moedas e visualizar o total consolidado em sua moeda local (BRL):

```javascript
async function convertExpense(expense) {
  const response = await fetch(
    `http://localhost:3000/convert?from=${expense.currency}&to=BRL&amount=${expense.amount}`
  );
  const result = await response.json();
  return result.data.convertedAmount;
}
```

### Características que permitem o reuso

1. **Independência de plataforma**: por ser REST/JSON, pode ser consumido por JavaScript, Python, Java, C#, PHP, Go, etc.
2. **Implantação como serviço independente**: pode rodar em seu próprio container/servidor e ser acessado por múltiplas aplicações simultaneamente.
3. **Resiliência incorporada**: o cliente não precisa se preocupar com falhas da API externa de câmbio; o serviço já trata isso internamente via retry + fallback.
4. **Configurável**: taxas de fallback e moeda base podem ser ajustadas por variáveis de ambiente sem recompilar ou reescrever código.

---

## 6. Conclusão

O desenvolvimento do **Currency Conversion Service** permitiu colocar em prática os conceitos de reuso de software estudados no Módulo 3 da disciplina.

### Lições aprendidas

- **Encapsular funcionalidades genéricas em serviços independentes** reduz duplicação de código e facilita a manutenção centralizada.
- **Padrões de resiliência** (retry com backoff e fallback) são essenciais quando o serviço depende de APIs externas, garantindo disponibilidade mesmo sob instabilidades de terceiros.
- **A separação de camadas** torna o código mais testável: foi possível escrever testes unitários isolados para a lógica de conversão e de taxa de câmbio, sem depender de servidor HTTP real.
- **A documentação clara (README)** é tão importante quanto o código, pois permite que outros desenvolvedores entendam como executar e integrar o serviço.

### Benefícios alcançados

- **Reusabilidade**: o serviço pode ser integrado em qualquer aplicação que necessite de conversão de moeda.
- **Baixo acoplamento**: mudanças na lógica de conversão não impactam clientes do serviço.
- **Disponibilidade**: o padrão de resiliência evita que falhas externas derrubem o serviço.
- **Testabilidade**: 19 testes automatizados cobrem unitários e integração, garantindo robustez.
- **Configurabilidade**: variáveis de ambiente permitem adaptação a diferentes contextos sem alteração de código.

Em suma, o microserviço atende a todos os requisitos do Trabalho 2: funcionalidade genérica, API REST documentada, padrão de resiliência aplicado, código em repositório com README, testes automatizados e relatório técnico. A solução está pronta para ser apresentada e utilizada como base de reuso em outros sistemas.

- **Um aprendizado que fica:** testes também podem estar errados. Durante a revisão encontramos um bug na taxa de fallback: o cálculo estava invertido (100 USD resultavam em ~17,24 BRL em vez de 580). Os testes originais tinham sido escritos com o valor errado, então passavam. Corrigimos o cálculo e os testes, e isso reforçou a importância de validar regras de domínio contra valores esperados reais.

---

## 7. Referências

1. Pinheiro, F. V. S. QXD0068 – Reuso de Software. Módulo 3: Tecnologias de Reuso. UFC Campus Quixadá, 2026.
2. Fielding, R. T. Architectural Styles and the Design of Network-based Software Architectures. 2000. (REST)
3. Newman, S. Building Microservices. O'Reilly Media, 2015.
4. Release It! Design and Deploy Production-Ready Software. Michael T. Nygard. (Padrões de resiliência: Circuit Breaker, Retry, Fallback)
5. Documentação oficial do Node.js: <https://nodejs.org/>
6. Documentação oficial do Express: <https://expressjs.com/>
7. OpenAPI Initiative. OpenAPI Specification v3.0.3. <https://spec.openapis.org/oas/v3.0.3>

---

## Anexo — Exemplos de Requisição e Resposta

### A.1 Conversão bem-sucedida (API externa)

**Requisição:**

```http
GET /convert?from=USD&to=BRL&amount=100 HTTP/1.1
Host: localhost:3000
```

**Resposta:**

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

### A.2 Conversão usando fallback (API externa indisponível)

**Requisição:**

```http
GET /convert?from=EUR&to=BRL&amount=50 HTTP/1.1
Host: localhost:3000
```

**Resposta (fonte fallback-cache):**

```json
{
  "success": true,
  "data": {
    "from": "EUR",
    "to": "BRL",
    "amount": 50,
    "convertedAmount": 315.00,
    "rate": 6.30,
    "source": "fallback-cache",
    "timestamp": "2026-11-27T10:05:00.000Z"
  }
}
```

### A.3 Moedas iguais (taxa de identidade)

**Requisição:**

```http
GET /convert?from=BRL&to=BRL&amount=250 HTTP/1.1
Host: localhost:3000
```

**Resposta:**

```json
{
  "success": true,
  "data": {
    "from": "BRL",
    "to": "BRL",
    "amount": 250,
    "convertedAmount": 250,
    "rate": 1,
    "source": "identity",
    "timestamp": "2026-11-27T10:10:00.000Z"
  }
}
```

### A.4 Erro de validação (parâmetro faltando)

**Requisição:**

```http
GET /convert?to=BRL&amount=100 HTTP/1.1
Host: localhost:3000
```

**Resposta (HTTP 400):**

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Moedas de origem e destino são obrigatórias"
  }
}
```

### A.5 Health check

**Requisição:**

```http
GET /health HTTP/1.1
Host: localhost:3000
```

**Resposta:**

```json
{
  "success": true,
  "status": "up",
  "service": "currency-conversion-service",
  "timestamp": "2026-11-27T10:00:00.000Z"
}
```

---

**Fim do relatório.**
