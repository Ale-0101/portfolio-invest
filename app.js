const DEFAULT_B3 = [];
const DEFAULT_CRYPTO = [];

const MARKET_B3 = {
  PETR4: { name: "Petrobras", price: 33.5, dailyChange: 1.8, sector: "Energia" },
  PETR3: { name: "Petrobras", price: 31.2, dailyChange: 1.4, sector: "Energia" },
  VALE3: { name: "Vale", price: 62.4, dailyChange: -0.6, sector: "Mineração" },
  ITUB4: { name: "Itaú Unibanco", price: 28.1, dailyChange: 0.9, sector: "Financeiro" },
  BBDC4: { name: "Bradesco", price: 14.7, dailyChange: -0.2, sector: "Financeiro" },
  ABEV3: { name: "Ambev", price: 13.8, dailyChange: 2.2, sector: "Consumo" },
};

const MARKET_CRYPTO = {
  BTC: { name: "Bitcoin", price: 64800, dailyChange: 2.4 },
  ETH: { name: "Ethereum", price: 3150, dailyChange: -1.1 },
  SOL: { name: "Solana", price: 142, dailyChange: 5.4 },
  XRP: { name: "XRP", price: 0.62, dailyChange: -2.8 },
  ADA: { name: "Cardano", price: 0.58, dailyChange: 1.9 },
};

const FX_RATE = 5.15;
const PRICE_REFRESH_MS = 30000;

const currency = (value, code = "BRL") =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: code,
    maximumFractionDigits: 2,
  }).format(value);

const percent = (value) => `${value.toFixed(2)}%`;

const loadState = (key, fallback) => {
  const saved = localStorage.getItem(key);
  return saved ? JSON.parse(saved) : fallback;
};

const saveState = (key, data) => {
  localStorage.setItem(key, JSON.stringify(data));
};

const b3Holdings = loadState("b3Holdings", DEFAULT_B3);
const cryptoHoldings = loadState("cryptoHoldings", DEFAULT_CRYPTO);
const balances = loadState("balances", { brl: 0, usd: 0 });

const headlineTotal = document.getElementById("headline-total");
const headlineResult = document.getElementById("headline-result");
const headlineB3Balance = document.getElementById("headline-b3-balance");
const headlineCryptoBalance = document.getElementById("headline-crypto-balance");
const b3Table = document.getElementById("b3-table");
const cryptoTable = document.getElementById("crypto-table");
const b3Invested = document.getElementById("b3-invested");
const b3Market = document.getElementById("b3-market");
const b3Result = document.getElementById("b3-result");
const cryptoInvested = document.getElementById("crypto-invested");
const cryptoMarket = document.getElementById("crypto-market");
const cryptoResult = document.getElementById("crypto-result");
const b3Chart = document.getElementById("b3-chart");
const cryptoChart = document.getElementById("crypto-chart");
const aiAlerts = document.getElementById("ai-alerts");
const aiOpportunities = document.getElementById("ai-opportunities");
const b3Balance = document.getElementById("b3-balance");
const cryptoBalance = document.getElementById("crypto-balance");
const fundsModal = document.getElementById("funds-modal");
const fundsForm = document.getElementById("funds-form");
const modalTitle = document.getElementById("modal-title");
const modalSubtitle = document.getElementById("modal-subtitle");
const closeModalButton = document.getElementById("close-modal");
const toast = document.getElementById("toast");
const assetModal = document.getElementById("asset-modal");
const assetModalTitle = document.getElementById("asset-modal-title");
const assetModalSubtitle = document.getElementById("asset-modal-subtitle");
const assetSearch = document.getElementById("asset-search");
const assetResults = document.getElementById("asset-results");
const closeAssetModal = document.getElementById("close-asset-modal");
const addB3Asset = document.getElementById("add-b3-asset");
const addCryptoAsset = document.getElementById("add-crypto-asset");

let activeDepositCurrency = "brl";
let activeAssetType = "b3";

const showToast = (message) => {
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2400);
};

const updateMockPrices = () => {
  Object.values(MARKET_B3).forEach((asset) => {
    const drift = (Math.random() - 0.5) * 0.6;
    asset.dailyChange = Math.max(Math.min(asset.dailyChange + drift, 6), -6);
    asset.price = Math.max(asset.price * (1 + drift / 100), 1);
  });

  Object.values(MARKET_CRYPTO).forEach((asset) => {
    const drift = (Math.random() - 0.5) * 1.2;
    asset.dailyChange = Math.max(Math.min(asset.dailyChange + drift, 8), -8);
    asset.price = Math.max(asset.price * (1 + drift / 100), 0.01);
  });
};

const buildRows = (holdings, market, code) =>
  holdings.map((item) => {
    const data = market[item.ticker || item.symbol];
    const price = data?.price ?? 0;
    const invested = item.quantity * item.avgPrice;
    const current = item.quantity * price;
    const gain = current - invested;
    return {
      name: item.ticker || item.symbol,
      label: data?.name ?? "Ativo personalizado",
      price,
      quantity: item.quantity,
      avgPrice: item.avgPrice,
      gain,
      current,
      invested,
      currency: code,
    };
  });

const renderChart = (chart, rows) => {
  chart.innerHTML = "";
  if (rows.length === 0) {
    chart.innerHTML = '<p class="muted">Nenhum ativo adicionado.</p>';
    return;
  }
  const total = rows.reduce((sum, row) => sum + row.current, 0) || 1;
  rows.forEach((row) => {
    const bar = document.createElement("div");
    bar.className = "bar";
    bar.style.height = `${Math.max((row.current / total) * 120, 12)}px`;
    bar.title = `${row.name}: ${currency(row.current, row.currency)}`;
    chart.appendChild(bar);
  });
};

const calculateTotals = (rows) =>
  rows.reduce(
    (acc, row) => {
      acc.current += row.current;
      acc.invested += row.invested;
      return acc;
    },
    { current: 0, invested: 0 }
  );

const updateHeadline = (b3Totals, cryptoTotals) => {
  const totalBrl = b3Totals.current + cryptoTotals.current * FX_RATE;
  const investedBrl = b3Totals.invested + cryptoTotals.invested * FX_RATE;
  const result = totalBrl - investedBrl;

  headlineB3Balance.textContent = currency(balances.brl, "BRL");
  headlineCryptoBalance.textContent = currency(balances.usd, "USD");
  headlineTotal.textContent = currency(totalBrl, "BRL");
  headlineResult.textContent = `${result >= 0 ? "+" : ""}${currency(
    result,
    "BRL"
  )}`;
  headlineResult.className = result >= 0 ? "positive" : "negative";
};

const updateSummary = (rows, investedEl, marketEl, resultEl, code) => {
  const totals = calculateTotals(rows);
  const gain = totals.current - totals.invested;

  investedEl.textContent = currency(totals.invested, code);
  marketEl.textContent = currency(totals.current, code);
  resultEl.textContent = `${gain >= 0 ? "+" : ""}${currency(gain, code)}`;
  resultEl.className = gain >= 0 ? "positive" : "negative";

  return totals;
};

const updateBalances = () => {
  b3Balance.textContent = currency(balances.brl, "BRL");
  cryptoBalance.textContent = currency(balances.usd, "USD");
};

const updateAI = (b3Rows, cryptoRows) => {
  const alerts = [];
  const opportunities = [
    "Moedas com forte volume e tendência de alta: SOL, BTC.",
    "Ações do setor financeiro com fundamentos positivos: ITUB4, BBDC4.",
    "Ativos com risco elevado para rebalanceamento: posições com alta correlação.",
  ];

  b3Rows.forEach((row) => {
    const dailyChange = MARKET_B3[row.name]?.dailyChange ?? 0;
    if (dailyChange <= -3) {
      alerts.push(
        `${row.name} caiu ${percent(
          Math.abs(dailyChange)
        )} hoje. Avaliar stop ou hedge.`
      );
    }
  });

  cryptoRows.forEach((row) => {
    const dailyChange = MARKET_CRYPTO[row.name]?.dailyChange ?? 0;
    if (dailyChange >= 4) {
      alerts.push(
        `${row.name} subiu ${percent(
          dailyChange
        )} hoje. Considere parcial de lucro.`
      );
    }
  });

  const sectorExposure = b3Rows.reduce((acc, row) => {
    const sector = MARKET_B3[row.name]?.sector || "Outros";
    acc[sector] = (acc[sector] || 0) + row.current;
    return acc;
  }, {});

  const totalB3 = b3Rows.reduce((sum, row) => sum + row.current, 0) || 1;
  Object.entries(sectorExposure).forEach(([sector, value]) => {
    const share = (value / totalB3) * 100;
    if (share >= 45) {
      alerts.push(
        `Concentração alta em ${sector}: ${percent(share)} da carteira B3.`
      );
    }
  });

  if (alerts.length === 0) {
    alerts.push(
      "Nenhum alerta crítico hoje. Continue acompanhando as metas de preço."
    );
  }

  aiAlerts.innerHTML = alerts.map((item) => `<li>${item}</li>`).join("");
  aiOpportunities.innerHTML = opportunities
    .map((item) => `<li>${item}</li>`)
    .join("");
};

const renderOperations = (rows, tableBody, currencyCode) => {
  if (rows.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="6" class="muted">Nenhum ativo adicionado ainda.</td>
      </tr>
    `;
    return;
  }
  tableBody.innerHTML = rows
    .map((row) => {
      const gainClass = row.gain >= 0 ? "positive" : "negative";
      return `
        <tr>
          <td>${row.name} <span class="muted">${row.label}</span></td>
          <td>${row.quantity.toFixed(4)}</td>
          <td>${currency(row.avgPrice, currencyCode)}</td>
          <td>${currency(row.price, currencyCode)}</td>
          <td class="${gainClass}">${currency(row.gain, currencyCode)}</td>
          <td>
            <div class="operation" data-asset="${row.name}" data-currency="${currencyCode}">
              <input type="number" step="0.0001" min="0" placeholder="Qtd" />
              <button type="button" class="buy">Comprar</button>
              <button type="button" class="secondary sell">Vender</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
};

const handleBuy = (assetKey, amount, market, holdings, currencyKey) => {
  const price = market[assetKey]?.price ?? 0;
  const cost = amount * price;
  if (amount <= 0) {
    showToast("Informe uma quantidade válida para compra.");
    return;
  }
  if (balances[currencyKey] < cost) {
    showToast("Saldo insuficiente para essa compra.");
    return;
  }

  const holding = holdings.find((item) => item.ticker === assetKey || item.symbol === assetKey);
  const currentQuantity = holding?.quantity ?? 0;
  const currentAvg = holding?.avgPrice ?? 0;
  const currentInvestment = currentQuantity * currentAvg;
  const newInvestment = amount * price;
  const newQuantity = currentQuantity + amount;
  const newAvg = (currentInvestment + newInvestment) / newQuantity;

  if (holding) {
    holding.quantity = newQuantity;
    holding.avgPrice = newAvg;
  } else {
    holdings.push({
      [currencyKey === "brl" ? "ticker" : "symbol"]: assetKey,
      quantity: amount,
      avgPrice: newAvg,
    });
  }

  balances[currencyKey] -= cost;
  showToast(`Compra registrada: ${assetKey}.`);
};

const handleSell = (assetKey, amount, market, holdings, currencyKey) => {
  const price = market[assetKey]?.price ?? 0;
  const holding = holdings.find((item) => item.ticker === assetKey || item.symbol === assetKey);
  if (!holding || holding.quantity <= 0) {
    showToast("Você não possui esse ativo na carteira.");
    return;
  }
  if (amount <= 0 || amount > holding.quantity) {
    showToast("Quantidade inválida para venda.");
    return;
  }

  holding.quantity -= amount;
  if (holding.quantity === 0) {
    holding.avgPrice = 0;
  }

  balances[currencyKey] += amount * price;
  showToast(`Venda registrada: ${assetKey}.`);
};

const bindOperations = () => {
  document.querySelectorAll(".operation").forEach((operation) => {
    const input = operation.querySelector("input");
    const buyButton = operation.querySelector(".buy");
    const sellButton = operation.querySelector(".sell");
    const assetKey = operation.dataset.asset;
    const currencyCode = operation.dataset.currency;
    const currencyKey = currencyCode === "BRL" ? "brl" : "usd";
    const market = currencyKey === "brl" ? MARKET_B3 : MARKET_CRYPTO;
    const holdings = currencyKey === "brl" ? b3Holdings : cryptoHoldings;

    buyButton.addEventListener("click", () => {
      const amount = Number(input.value);
      handleBuy(assetKey, amount, market, holdings, currencyKey);
      persistAndRender();
    });

    sellButton.addEventListener("click", () => {
      const amount = Number(input.value);
      handleSell(assetKey, amount, market, holdings, currencyKey);
      persistAndRender();
    });
  });
};

const renderDashboard = () => {
  const b3Rows = buildRows(b3Holdings, MARKET_B3, "BRL");
  const cryptoRows = buildRows(cryptoHoldings, MARKET_CRYPTO, "USD");

  renderOperations(b3Rows, b3Table, "BRL");
  renderOperations(cryptoRows, cryptoTable, "USD");
  renderChart(b3Chart, b3Rows);
  renderChart(cryptoChart, cryptoRows);

  const b3Totals = updateSummary(b3Rows, b3Invested, b3Market, b3Result, "BRL");
  const cryptoTotals = updateSummary(
    cryptoRows,
    cryptoInvested,
    cryptoMarket,
    cryptoResult,
    "USD"
  );

  updateBalances();
  updateHeadline(b3Totals, cryptoTotals);
  updateAI(b3Rows, cryptoRows);
  bindOperations();
};

const persistAndRender = () => {
  saveState("b3Holdings", b3Holdings);
  saveState("cryptoHoldings", cryptoHoldings);
  saveState("balances", balances);
  renderDashboard();
};

const openFundsModal = (currency) => {
  activeDepositCurrency = currency;
  modalTitle.textContent =
    currency === "brl" ? "Adicionar fundos B3" : "Adicionar fundos Crypto";
  modalSubtitle.textContent =
    currency === "brl"
      ? "Deposite o valor em Reais para operações na B3."
      : "Deposite o valor em Dólares para operações em cripto.";
  fundsForm.reset();
  fundsModal.classList.add("show");
  fundsModal.setAttribute("aria-hidden", "false");
};

const closeFundsModal = () => {
  fundsModal.classList.remove("show");
  fundsModal.setAttribute("aria-hidden", "true");
};

const openAssetModal = (type) => {
  activeAssetType = type;
  assetModalTitle.textContent =
    type === "b3" ? "Adicionar ação" : "Adicionar criptomoeda";
  assetModalSubtitle.textContent =
    type === "b3"
      ? "Busque pelo nome ou ticker da ação."
      : "Busque pelo nome ou símbolo da criptomoeda.";
  assetSearch.value = "";
  assetResults.innerHTML = "";
  assetModal.classList.add("show");
  assetModal.setAttribute("aria-hidden", "false");
  assetSearch.focus();
};

const closeAssetSearchModal = () => {
  assetModal.classList.remove("show");
  assetModal.setAttribute("aria-hidden", "true");
};

const renderAssetResults = (results) => {
  if (results.length === 0) {
    assetResults.innerHTML = '<p class="muted">Nenhum resultado encontrado.</p>';
    return;
  }
  assetResults.innerHTML = results
    .map(
      (item) => `
      <div class="search-item">
        <span>${item.symbol} — ${item.name}</span>
        <button type="button" data-symbol="${item.symbol}" class="add-asset">Adicionar</button>
      </div>
    `
    )
    .join("");

  assetResults.querySelectorAll(".add-asset").forEach((button) => {
    button.addEventListener("click", () => {
      addAssetToPortfolio(button.dataset.symbol);
    });
  });
};

const renderCustomAssetOption = (query) => {
  if (!query.trim()) {
    return;
  }
  const symbol = query.trim().toUpperCase();
  assetResults.innerHTML += `
    <div class="search-item custom">
      <span>Adicionar ativo personalizado: ${symbol}</span>
      <button type="button" data-symbol="${symbol}" class="add-asset">Adicionar</button>
    </div>
  `;
  const customButton = assetResults.querySelector(".search-item.custom .add-asset");
  if (customButton) {
    customButton.addEventListener("click", () => {
      addAssetToPortfolio(customButton.dataset.symbol);
    });
  }
};

const addAssetToPortfolio = (symbol) => {
  const holdings = activeAssetType === "b3" ? b3Holdings : cryptoHoldings;
  const exists = holdings.some(
    (item) => item.ticker === symbol || item.symbol === symbol
  );
  if (exists) {
    showToast("Esse ativo já está na sua carteira.");
    return;
  }
  holdings.push({
    [activeAssetType === "b3" ? "ticker" : "symbol"]: symbol,
    quantity: 0,
    avgPrice: 0,
  });
  persistAndRender();
  closeAssetSearchModal();
  showToast("Ativo adicionado à carteira.");
};

const filterAssetSearch = (query, market) => {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    renderAssetResults([]);
    return;
  }
  const results = Object.entries(market)
    .filter(([symbol, data]) => {
      const name = data.name.toLowerCase();
      return symbol.toLowerCase().includes(normalized) || name.includes(normalized);
    })
    .map(([symbol, data]) => ({ symbol, name: data.name }));
  renderAssetResults(results);
  renderCustomAssetOption(query);
};

fundsForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const amount = Number(new FormData(fundsForm).get("amount"));
  if (amount <= 0) {
    showToast("Informe um valor válido para depósito.");
    return;
  }
  balances[activeDepositCurrency] += amount;
  closeFundsModal();
  showToast("Depósito realizado com sucesso.");
  persistAndRender();
});

closeModalButton.addEventListener("click", closeFundsModal);
closeAssetModal.addEventListener("click", closeAssetSearchModal);

addB3Asset.addEventListener("click", () => openAssetModal("b3"));
addCryptoAsset.addEventListener("click", () => openAssetModal("crypto"));

assetSearch.addEventListener("input", (event) => {
  const market = activeAssetType === "b3" ? MARKET_B3 : MARKET_CRYPTO;
  filterAssetSearch(event.target.value, market);
});

const addB3Funds = document.getElementById("add-b3-funds");
const addCryptoFunds = document.getElementById("add-crypto-funds");

addB3Funds.addEventListener("click", () => openFundsModal("brl"));
addCryptoFunds.addEventListener("click", () => openFundsModal("usd"));

setInterval(() => {
  updateMockPrices();
  renderDashboard();
}, PRICE_REFRESH_MS);

renderDashboard();
