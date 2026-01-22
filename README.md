# Painel Centralizado de Gestão de Investimentos

## Visão Geral
Este projeto tem como objetivo criar um painel unificado para monitorar, analisar e apoiar decisões de investimento em ações brasileiras (B3) e criptomoedas, combinando dados de mercado, indicadores de performance e insights baseados em IA.

## Objetivos Principais
- Consolidar a visão da carteira de ações e criptomoedas em uma única interface.
- Exibir métricas claras de performance (valor atual, variação diária, ganhos/perdas acumulados).
- Fornecer alertas inteligentes, sugestões de rebalanceamento e oportunidades de mercado.

## Módulos do Produto

### 1. Carteira da Bolsa Brasileira (B3)
- **Cadastro manual de ativos**: ticker, quantidade e preço médio de compra.
- **Valor atual da carteira (BRL)**: cálculo baseado em preço de mercado e preço médio.
- **Monitoramento em tempo real**: variação diária e ganhos/perdas acumulados por ativo e por carteira.

### 2. Carteira de Criptomoedas
- **Cadastro manual de criptoativos**: símbolo, quantidade e preço médio de compra.
- **Valor atual da carteira (USD/BRL)**: cálculo com conversão opcional.
- **Monitoramento em tempo real**: variação diária e ganhos/perdas acumulados.

### 3. Análise de Mercado e Inteligência (IA)
#### A. Análise da Carteira do Usuário
- **Alertas inteligentes**: preço-alvo, movimentos bruscos e notícias relevantes.
- **Sugestões de rebalanceamento**: performance e correlação entre ativos.
- **Identificação de concentração**: risco de exposição por setor/ativo.

#### B. Identificação de Oportunidades de Mercado
- **Tendências e padrões**: análise técnica e sentimento de notícias/redes sociais.
- **Sugestões de novos investimentos**: filtros por volume, tendência e fundamentos.
- **Sinais de compra/venda**: alinhados ao perfil de risco do usuário.

#### C. Fontes de Dados
- Cotações em tempo real via APIs de bolsas e corretoras.
- Notícias e mídias sociais com análise de sentimento.
- Dados on-chain para cripto (whales, volume, transações).

### 4. Dashboard Visual
- **Visão geral consolidada**: patrimônio total e variação diária.
- **Gráficos interativos**: composição, evolução e comparativos de performance.
- **Listas de ativos**: tabelas separadas para ações e criptos.
- **Card de oportunidades/alertas**: insights acionáveis da IA.

## Roadmap Sugerido

### Fase 1 — MVP
- Implementar carteiras básicas (B3 e cripto).
- Integrar APIs de preços em tempo real.
- Construir dashboard visual inicial.

### Fase 2 — Análise Básica
- Adicionar cálculos de performance.
- Incluir alertas simples (ex.: variação diária > 5%).
- Criar gráficos de performance.

### Fase 3 — Integração de IA
- Desenvolver ou integrar módulo de IA.
- Conectar fontes avançadas de dados (notícias/sentimento).
- Validar modelos de recomendação.

### Fase 4 — Polimento e Escala
- Melhorias de UI/UX.
- Funcionalidades avançadas (conexão com corretoras, relatórios).

## Tecnologias Sugeridas
- **Backend**: Python (pandas, scikit-learn) ou Node.js.
- **Frontend**: React.js ou Vue.js.
- **APIs de dados**: Alpha Vantage, HG Brasil, Binance, CoinGecko.
- **IA/ML**: NLP para sentimento e análise de padrões.

## Próximos Passos
1. Definir o stack principal (Python/Node + React/Vue).
2. Criar protótipo de UI com métricas básicas.
3. Selecionar APIs e definir o modelo de dados inicial.
4. Planejar a integração da camada de IA.

## Como executar o protótipo
1. Inicie um servidor local na raiz do projeto:
   ```bash
   python -m http.server 8000
   ```
2. Abra o navegador em `http://localhost:8000`.

> O protótipo utiliza dados simulados e armazenamento local do navegador para persistir os ativos cadastrados.

## MVP Simulador de Carteira com Saldo Virtual
O protótipo atual simula depósitos em BRL/USD e operações de compra/venda com preço médio recalculado. Os preços são atualizados periodicamente com dados simulados.

### Regras implementadas
- **Compra**: valida saldo disponível, debita o valor da compra e recalcula o preço médio.
- **Venda**: valida a quantidade disponível, credita o valor da venda e mantém o preço médio.
