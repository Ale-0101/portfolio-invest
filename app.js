const DEFAULT_B3 = [];
const DEFAULT_CRYPTO = [];

const BRAPI_BASE = "https://brapi.dev/api";
const COINGECKO_BASE = "https://api.coingecko.com/api/v3";

const FX_RATE = 5.15;
const PRICE_REFRESH_MS = 30000;
const SEARCH_DEBOUNCE_MS = 300;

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

const priceCacheB3 = {};
const priceCacheCrypto = {};
const b3Universe = { items: [], loaded: false };
const cryptoUniverse = { items: [], loaded: false };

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
const addB3Funds = document.getElementById("add-b3-funds");
const addCryptoFunds = document.getElementById("add-crypto-funds");

let activeDepositCurrency = "brl";
let activeAssetType = "b3";
let searchTimeout;
let latestSearchToken = 0;

const showToast = (message) => {
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2400);
};

const normalizeSymbol = (value) => value.trim().toUpperCase();

const buildRows = (holdings, code) =>
  holdings.map((item) => {
    const key = item.ticker || item.symbol;
    const cache = code === "BRL" ? priceCacheB3[key] : priceCacheCrypto[key];
    const price = cache?.price ?? 0;
    const invested = item.quantity * item.avgPrice;
    const current = item.quantity * price;
    const gain = current - invested;
    return {
      name: key,
      label: item.name || "Ativo personalizado",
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

const getDailyChange = (symbol, currencyCode) => {
  const cache = currencyCode === "BRL" ? priceCacheB3[symbol] : priceCacheCrypto[symbol];
  return cache?.dailyChange ?? 0;
};

const updateAI = (b3Rows, cryptoRows) => {
  const alerts = [];
  const opportunities = [
    "Moedas com forte volume e tendência de alta: SOL, BTC.",
    "Ações do setor financeiro com fundamentos positivos: ITUB4, BBDC4.",
    "Ativos com risco elevado para rebalanceamento: posições com alta correlação.",
  ];

  b3Rows.forEach((row) => {
    const dailyChange = getDailyChange(row.name, "BRL");
    if (dailyChange <= -3) {
      alerts.push(
        `${row.name} caiu ${percent(
          Math.abs(dailyChange)
        )} hoje. Avaliar stop ou hedge.`
      );
    }
  });

  cryptoRows.forEach((row) => {
    const dailyChange = getDailyChange(row.name, "USD");
    if (dailyChange >= 4) {
      alerts.push(
        `${row.name} subiu ${percent(
          dailyChange
        )} hoje. Considere parcial de lucro.`
      );
    }
  });

  const sectorExposure = b3Rows.reduce((acc, row) => {
    const sector = priceCacheB3[row.name]?.sector || "Outros";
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
              <button type="button" class="ghost delete">Excluir</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
};

const handleBuy = (assetKey, amount, holdings, currencyKey) => {
  const price =
    currencyKey === "brl" ? priceCacheB3[assetKey]?.price : priceCacheCrypto[assetKey]?.price;
  const normalizedPrice = price ?? 0;
  const cost = amount * normalizedPrice;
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
  const newInvestment = amount * normalizedPrice;
  const newQuantity = currentQuantity + amount;
  const newAvg = newQuantity > 0 ? (currentInvestment + newInvestment) / newQuantity : 0;

  if (holding) {
    holding.quantity = newQuantity;
    holding.avgPrice = newAvg;
  }

  balances[currencyKey] -= cost;
  showToast(`Compra registrada: ${assetKey}.`);
};

const handleSell = (assetKey, amount, holdings, currencyKey) => {
  const price =
    currencyKey === "brl" ? priceCacheB3[assetKey]?.price : priceCacheCrypto[assetKey]?.price;
  const normalizedPrice = price ?? 0;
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

  balances[currencyKey] += amount * normalizedPrice;
  showToast(`Venda registrada: ${assetKey}.`);
};

const removeAsset = (assetKey, holdings) => {
  const index = holdings.findIndex(
    (item) => item.ticker === assetKey || item.symbol === assetKey
  );
  if (index >= 0) {
    holdings.splice(index, 1);
  }
};

const bindOperations = () => {
  document.querySelectorAll(".operation").forEach((operation) => {
    const input = operation.querySelector("input");
    const buyButton = operation.querySelector(".buy");
    const sellButton = operation.querySelector(".sell");
    const deleteButton = operation.querySelector(".delete");
    const assetKey = operation.dataset.asset;
    const currencyCode = operation.dataset.currency;
    const currencyKey = currencyCode === "BRL" ? "brl" : "usd";
    const holdings = currencyKey === "brl" ? b3Holdings : cryptoHoldings;

    buyButton.addEventListener("click", () => {
      const amount = Number(input.value);
      handleBuy(assetKey, amount, holdings, currencyKey);
      persistAndRender();
    });

    sellButton.addEventListener("click", () => {
      const amount = Number(input.value);
      handleSell(assetKey, amount, holdings, currencyKey);
      persistAndRender();
    });

    deleteButton.addEventListener("click", () => {
      removeAsset(assetKey, holdings);
      persistAndRender();
    });
  });
};

const renderDashboard = () => {
  const b3Rows = buildRows(b3Holdings, "BRL");
  const cryptoRows = buildRows(cryptoHoldings, "USD");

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
        <button type="button" data-symbol="${item.symbol}" data-name="${item.name}" data-id="${item.id || ""}" class="add-asset">Adicionar</button>
      </div>
    `
    )
    .join("");

  assetResults.querySelectorAll(".add-asset").forEach((button) => {
    button.addEventListener("click", () => {
      addAssetToPortfolio({
        symbol: button.dataset.symbol,
        name: button.dataset.name,
        id: button.dataset.id || null,
      });
    });
  });
};

const renderCustomAssetOption = (query) => {
  if (!query.trim()) {
    return;
  }
  const symbol = normalizeSymbol(query);
  assetResults.innerHTML += `
    <div class="search-item custom">
      <span>Adicionar ativo personalizado: ${symbol}</span>
      <button type="button" data-symbol="${symbol}" class="add-asset">Adicionar</button>
    </div>
  `;
  const customButton = assetResults.querySelector(".search-item.custom .add-asset");
  if (customButton) {
    customButton.addEventListener("click", () => {
      addAssetToPortfolio({ symbol, name: symbol, id: null });
    });
  }
};

const addAssetToPortfolio = ({ symbol, name, id }) => {
  const holdings = activeAssetType === "b3" ? b3Holdings : cryptoHoldings;
  const normalized = normalizeSymbol(symbol);
  const exists = holdings.some(
    (item) => item.ticker === normalized || item.symbol === normalized
  );
  if (exists) {
    showToast("Esse ativo já está na sua carteira.");
    return;
  }

  if (activeAssetType === "b3") {
    holdings.push({
      ticker: normalized,
      name: name || normalized,
      quantity: 0,
      avgPrice: 0,
    });
  } else {
    holdings.push({
      symbol: normalized,
      name: name || normalized,
      id: id || null,
      quantity: 0,
      avgPrice: 0,
    });
  }

  persistAndRender();
  closeAssetSearchModal();
  showToast("Ativo adicionado à carteira.");
};

const loadB3Universe = async () => {
  if (b3Universe.loaded) {
    return b3Universe.items;
  }
  try {
    const response = await fetch(`${BRAPI_BASE}/available`);
    const data = await response.json();
    const stocks = data?.stocks || data?.stocks || [];
    b3Universe.items = stocks.map((symbol) => ({
      symbol: symbol.toUpperCase(),
      name: symbol.toUpperCase(),
    }));
    b3Universe.loaded = true;
  } catch (error) {
    b3Universe.items = [];
  }
  return b3Universe.items;
};

const searchB3Assets = async (query) => {
  if (!query.trim()) {
    return [];
  }
  try {
    const response = await fetch(
      `${BRAPI_BASE}/quote/list?search=${encodeURIComponent(query)}`
    );
    const data = await response.json();
    const results = data?.stocks || data?.results || [];
    if (results.length > 0) {
      return results.map((item) => ({
        symbol: (item.stock || item.symbol || item.ticker || "").toUpperCase(),
        name: item.name || item.longName || item.companyName || "Ativo",
      }));
    }
  } catch (error) {
    // ignore
  }
  const universe = await loadB3Universe();
  return universe.filter((item) =>
    item.symbol.toLowerCase().includes(query.toLowerCase())
  );
};

const loadCryptoUniverse = async () => {
  if (cryptoUniverse.loaded) {
    return cryptoUniverse.items;
  }
  const pages = [1, 2, 3, 4];
  const results = [];
  for (const page of pages) {
    try {
      const response = await fetch(
        `${COINGECKO_BASE}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page=${page}&sparkline=false`
      );
      const data = await response.json();
      data.forEach((coin) => {
        results.push({
          id: coin.id,
          symbol: coin.symbol.toUpperCase(),
          name: coin.name,
          price: coin.current_price,
          dailyChange: coin.price_change_percentage_24h ?? 0,
        });
      });
    } catch (error) {
      // ignore
    }
  }
  cryptoUniverse.items = results;
  cryptoUniverse.loaded = true;
  results.forEach((coin) => {
    priceCacheCrypto[coin.symbol] = {
      price: coin.price,
      dailyChange: coin.dailyChange,
    };
  });
  return results;
};

const searchCryptoAssets = async (query) => {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return [];
  }
  const universe = await loadCryptoUniverse();
  const filtered = universe
    .filter((item) => {
      return (
        item.symbol.toLowerCase().includes(normalized) ||
        item.name.toLowerCase().includes(normalized)
      );
    })
    .slice(0, 15);
  if (filtered.length > 0) {
    return filtered.map((item) => ({
      symbol: item.symbol,
      name: item.name,
      id: item.id,
    }));
  }
  try {
    const response = await fetch(
      `${COINGECKO_BASE}/search?query=${encodeURIComponent(query)}`
    );
    const data = await response.json();
    return (data?.coins || []).slice(0, 15).map((coin) => ({
      symbol: coin.symbol.toUpperCase(),
      name: coin.name,
      id: coin.id,
    }));
  } catch (error) {
    return [];
  }
};

const filterAssetSearch = async (query, token) => {
  if (token !== latestSearchToken) {
    return;
  }
  const searchResults =
    activeAssetType === "b3"
      ? await searchB3Assets(query)
      : await searchCryptoAssets(query);
  if (token !== latestSearchToken) {
    return;
  }
  renderAssetResults(searchResults);
  renderCustomAssetOption(query);
};

const refreshB3Prices = async () => {
  const tickers = b3Holdings.map((item) => item.ticker).filter(Boolean);
  if (tickers.length === 0) {
    return;
  }
  try {
    const response = await fetch(`${BRAPI_BASE}/quote/${tickers.join(",")}`);
    const data = await response.json();
    const results = data?.results || [];
    results.forEach((item) => {
      const symbol = item.symbol?.toUpperCase() || item.ticker;
      if (!symbol) {
        return;
      }
      priceCacheB3[symbol] = {
        price: item.regularMarketPrice ?? 0,
        dailyChange: item.regularMarketChangePercent ?? 0,
        sector: item.sector || "Outros",
      };
    });
  } catch (error) {
    // ignore
  }
};

const refreshCryptoPrices = async () => {
  const ids = cryptoHoldings.map((item) => item.id).filter(Boolean);
  if (ids.length === 0) {
    return;
  }
  try {
    const response = await fetch(
      `${COINGECKO_BASE}/simple/price?ids=${ids.join(",")}&vs_currencies=usd&include_24hr_change=true`
    );
    const data = await response.json();
    cryptoHoldings.forEach((holding) => {
      if (!holding.id || !data[holding.id]) {
        return;
      }
      priceCacheCrypto[holding.symbol] = {
        price: data[holding.id].usd ?? 0,
        dailyChange: data[holding.id].usd_24h_change ?? 0,
      };
    });
  } catch (error) {
    // ignore
  }
};

const refreshPrices = async () => {
  await Promise.all([refreshB3Prices(), refreshCryptoPrices()]);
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
  const query = event.target.value;
  clearTimeout(searchTimeout);
  latestSearchToken += 1;
  const token = latestSearchToken;
  searchTimeout = setTimeout(() => {
    filterAssetSearch(query, token);
  }, SEARCH_DEBOUNCE_MS);
});

addB3Funds.addEventListener("click", () => openFundsModal("brl"));
addCryptoFunds.addEventListener("click", () => openFundsModal("usd"));

const init = async () => {
  await loadB3Universe();
  await loadCryptoUniverse();
  await refreshPrices();
  renderDashboard();
  setInterval(async () => {
    await refreshPrices();
    renderDashboard();
  }, PRICE_REFRESH_MS);
};

init();
