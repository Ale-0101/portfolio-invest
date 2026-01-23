# Resumo Técnico — Dashboard de Investimentos com APIs

## Visão Geral
Dashboard para gestão de carteiras virtuais de ações B3 e criptomoedas, começando do zero com total controle do usuário sobre seleção de ativos e simulação de operações.

## Fluxo Principal do Usuário
1. Adicionar saldo virtual (BRL para B3, USD para Crypto).
2. Buscar e adicionar ativos manualmente via modal de busca.
3. Simular operações de compra/venda com cálculo automático de preço médio.
4. Monitorar valorização e resultados em tempo real.

## Regras de Negócio Essenciais
### Preço Médio (Custo Médio)
```javascript
// NOVA COMPRA: Atualiza preço médio
novo_preco_medio = (
    (quantidade_atual * preco_medio_atual) +
    (quantidade_comprada * preco_compra_atual)
) / (quantidade_atual + quantidade_comprada)

// VENDA: Mantém preço médio inalterado
// Apenas reduz quantidade, preço médio permanece igual
```

### Saldo e Validações
- Saldo B3 (BRL) e Saldo Crypto (USD) separados.
- Compra: verifica se saldo ≥ (quantidade × preço_atual).
- Venda: verifica se quantidade à vender ≤ quantidade na carteira.
- Venda creditada ao saldo correspondente.

## Arquitetura de APIs Gratuitas
### 1) Busca de Tickers (Adicionar Ativos)
| Mercado | API Recomendada | Endpoint | Chave Necessária |
| --- | --- | --- | --- |
| Ações B3 | Alpha Vantage | SYMBOL_SEARCH | Sim (500/dia) |
| Criptomoedas | CoinGecko | /search | Não (50/min) |

### 2) Cotações em Tempo Real
| Mercado | API Recomendada | Endpoint | Vantagem |
| --- | --- | --- | --- |
| Ações B3 | Brapi.dev | /api/quote/{tickers} | Brasileira, multi-ativo |
| Criptomoedas | CoinGecko | /simple/price | Suporte multi-moeda |

## Estrutura Técnica do Backend
### Serviço Centralizado de Preços
```javascript
class PriceService {
  async searchStocks(query) {
    // Usa Alpha Vantage, filtra por exchange: "SAO"
    // Retorna: [{symbol: "PETR4.SAO", name: "Petrobras"...}]
  }

  async searchCrypto(query) {
    // Usa CoinGecko /search
    // Retorna: [{id: "bitcoin", symbol: "btc", name: "Bitcoin"...}]
  }

  async getBatchQuotes(stockTickers, cryptoTickers) {
    // 1. Brapi.dev para ações (multi-ticker)
    // 2. CoinGecko para cripto (multi-coin)
    // Retorna objeto unificado: {PETR4: {price: 36.25, currency: "BRL"...}}
  }
}
```

### Endpoints do Backend
```javascript
GET    /api/search/stocks?q=petrobras   // Busca ações
GET    /api/search/crypto?q=bitcoin     // Busca cripto
POST   /api/prices/batch                // Preços em lote
POST   /api/assets                      // Adicionar ativo à carteira
POST   /api/transaction/buy             // Comprar
POST   /api/transaction/sell            // Vender
```

## Fluxo de Dados Frontend
### 1) Adicionar Novo Ativo
```
Usuário clica "+ Adicionar" → Modal de busca → Digita "Vale" →
Frontend chama /api/search/stocks?q=vale → Exibe lista →
Seleciona VALE3 → Frontend POST /api/assets → Atualiza tabela
```

### 2) Atualização de Preços (Polling)
```
A cada 30s: Frontend coleta todos tickers da carteira →
POST /api/prices/batch com {stocks: ["PETR4", "VALE3"], crypto: ["bitcoin"]} →
Backend consulta APIs externas → Retorna preços →
Frontend recalcula: valor_mercado, resultado, totais
```

## Modelo de Dados Simplificado
```sql
-- Tabela user_assets
id | user_id | type ('stock'/'crypto') | ticker | quantity | avg_price
---|---------|------------------------|--------|----------|-----------
1  | 123     | stock                  | PETR4  | 100      | 36.50
2  | 123     | crypto                 | bitcoin| 0.5      | 45000.00

-- Tabela user_balances
user_id | balance_brl | balance_usd
--------|-------------|------------
123     | 1000.00     | 500.00
```

## Checklist de Implementação Priorizado
### Fase 1: MVP Básico (Semana 1)
- Modelo de dados user_assets e user_balances.
- Endpoints de busca (Alpha Vantage + CoinGecko).
- Endpoint de preços em lote (Brapi + CoinGecko).
- Frontend: tabelas vazias + botão "+ Adicionar".
- Modal de busca funcional.

### Fase 2: Operações (Semana 2)
- Lógica de compra com cálculo de preço médio.
- Lógica de venda (mantém preço médio).
- Atualização automática de saldos.
- Barra de resumo com totais.

### Fase 3: Polimento (Semana 3)
- Polling automático de preços (30s).
- Cache de preços no backend (15-30s).
- Tratamento de erros de API.
- Validações de saldo/quantidade no frontend.

## Estratégia de Otimização de APIs
| API | Limite | Estratégia |
| --- | --- | --- |
| Alpha Vantage | 500/dia | Usar apenas para busca, não para cotações |
| Brapi.dev | Uso pessoal livre | Ideal para cotações em lote de ações |
| CoinGecko | 50/min (sem chave) | Cache essencial, chamadas em lote |

**Regra de ouro:** nunca fazer uma chamada de API por ativo. Sempre agrupar em lotes.

## Próximos Passos Imediatos
- Criar contas e obter chaves das APIs.
- Implementar PriceService no backend.
- Criar modal de busca no frontend.
- Implementar polling básico de preços.
