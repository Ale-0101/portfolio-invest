const DEFAULT_B3 = [
  { ticker: "PETR4", quantity: 120, avgPrice: 28.4 },
  { ticker: "VALE3", quantity: 75, avgPrice: 61.2 },
  { ticker: "ITUB4", quantity: 100, avgPrice: 24.8 },
];

const DEFAULT_CRYPTO = [
  { symbol: "BTC", quantity: 0.25, avgPrice: 42000 },
  { symbol: "ETH", quantity: 2.5, avgPrice: 2200 },
  { symbol: "SOL", quantity: 30, avgPrice: 48 },
];

const MARKET_B3 = {
  PETR4: { price: 33.5, dailyChange: 1.8, sector: "Energia" },
  VALE3: { price: 62.4, dailyChange: -0.6, sector: "Mineração" },
  ITUB4: { price: 28.1, dailyChange: 0.9, sector: "Financeiro" },
  ABEV3: { price: 13.8, dailyChange: 2.2, sector: "Consumo" },
};

const MARKET_CRYPTO = {
  BTC: { price: 64800, dailyChange: 2.4 },
  ETH: { price: 3150, dailyChange: -1.1 },
  SOL: { price: 142, dailyChange: 5.4 },
  XRP: { price: 0.62, dailyChange: -2.8 },
};

const FX_RATE = 5.15;

const currency = (value, code = "BRL") =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: code,
    maximumFractionDigits: code === "BRL" ? 2 : 2,
  }).format(value);

const percent = (value) => `${value.toFixed(2)}%`;

const loadHoldings = (key, fallback) => {
  const saved = localStorage.getItem(key);
  return saved ? JSON.parse(saved) : fallback;
};

const saveHoldings = (key, data) => {
  localStorage.setItem(key, JSON.stringify(data));
};

const b3Holdings = loadHoldings("b3Holdings", DEFAULT_B3);
const cryptoHoldings = loadHoldings("cryptoHoldings", DEFAULT_CRYPTO);

const headlineTotal = document.getElementById("headline-total");
const headlineDaily = document.getElementById("headline-daily");
const b3Table = document.getElementById("b3-table");
const cryptoTable = document.getElementById("crypto-table");
const b3Current = document.getElementById("b3-current");
const b3Gain = document.getElementById("b3-gain");
const cryptoCurrent = document.getElementById("crypto-current");
const cryptoCurrentBrl = document.getElementById("crypto-current-brl");
const cryptoGain = document.getElementById("crypto-gain");
const b3Chart = document.getElementById("b3-chart");
const cryptoChart = document.getElementById("crypto-chart");
const aiAlerts = document.getElementById("ai-alerts");
const aiOpportunities = document.getElementById("ai-opportunities");

const buildRows = (holdings, market, code) =>
  holdings.map((item) => {
    const data = market[item.ticker || item.symbol];
    const price = data?.price ?? 0;
    const dailyChange = data?.dailyChange ?? 0;
    const invested = item.quantity * item.avgPrice;
    const current = item.quantity * price;
    const gain = current - invested;
    return {
      name: item.ticker || item.symbol,
      price,
      quantity: item.quantity,
      dailyChange,
      gain,
      current,
      invested,
      currency: code,
    };
  });

const renderTable = (table, rows) => {
  table.innerHTML = rows
    .map((row) => {
      const gainClass = row.gain >= 0 ? "positive" : "negative";
      const dailyClass = row.dailyChange >= 0 ? "positive" : "negative";
      return `
        <tr>
          <td>${row.name}</td>
          <td>${currency(row.price, row.currency)}</td>
          <td>${row.quantity}</td>
          <td class="${dailyClass}">${percent(row.dailyChange)}</td>
          <td class="${gainClass}">${currency(row.gain, row.currency)}</td>
        </tr>
      `;
    })
    .join("");
};

const renderChart = (chart, rows) => {
  chart.innerHTML = "";
  const total = rows.reduce((sum, row) => sum + row.current, 0) || 1;
  rows.forEach((row) => {
    const bar = document.createElement("div");
    bar.className = "bar";
    bar.style.height = `${Math.max((row.current / total) * 120, 12)}px`;
    bar.title = `${row.name}: ${currency(row.current, row.currency)}`;
    chart.appendChild(bar);
  });
};

const updateHeadline = (b3Totals, cryptoTotals) => {
  const totalBrl = b3Totals.current + cryptoTotals.current * FX_RATE;
  const totalInvested =
    b3Totals.invested + cryptoTotals.invested * FX_RATE;
  const dailyChangeValue =
    b3Totals.dailyChange + cryptoTotals.dailyChange * FX_RATE;
  const dailyPercent = (dailyChangeValue / totalInvested) * 100;

  headlineTotal.textContent = currency(totalBrl, "BRL");
  headlineDaily.textContent = `${dailyPercent >= 0 ? "+" : ""}${percent(
    dailyPercent
  )}`;
  headlineDaily.className = dailyPercent >= 0 ? "positive" : "negative";
};

const updateSummary = (rows, currentEl, gainEl, code, extraEl) => {
  const totals = rows.reduce(
    (acc, row) => {
      acc.current += row.current;
      acc.invested += row.invested;
      acc.dailyChange += row.current * (row.dailyChange / 100);
      return acc;
    },
    { current: 0, invested: 0, dailyChange: 0 }
  );

  const gain = totals.current - totals.invested;
  currentEl.textContent = currency(totals.current, code);
  gainEl.textContent = `${gain >= 0 ? "+" : ""}${currency(gain, code)}`;
  gainEl.className = gain >= 0 ? "positive" : "negative";

  if (extraEl) {
    extraEl.textContent = currency(totals.current * FX_RATE, "BRL");
  }

  return totals;
};

const updateAI = (b3Rows, cryptoRows) => {
  const alerts = [];
  const opportunities = [
    "Moedas com forte volume e tendência de alta: SOL, BTC.",
    "Ações do setor financeiro com fundamentos positivos: ITUB4, BBDC4.",
    "Ativos com risco elevado para rebalanceamento: posições com alta correlação.",
  ];

  b3Rows.forEach((row) => {
    if (row.dailyChange <= -3) {
      alerts.push(
        `${row.name} caiu ${percent(
          Math.abs(row.dailyChange)
        )} hoje. Avaliar stop ou hedge.`
      );
    }
  });

  cryptoRows.forEach((row) => {
    if (row.dailyChange >= 4) {
      alerts.push(
        `${row.name} subiu ${percent(
          row.dailyChange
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

const renderDashboard = () => {
  const b3Rows = buildRows(b3Holdings, MARKET_B3, "BRL");
  const cryptoRows = buildRows(cryptoHoldings, MARKET_CRYPTO, "USD");

  renderTable(b3Table, b3Rows);
  renderTable(cryptoTable, cryptoRows);
  renderChart(b3Chart, b3Rows);
  renderChart(cryptoChart, cryptoRows);

  const b3Totals = updateSummary(b3Rows, b3Current, b3Gain, "BRL");
  const cryptoTotals = updateSummary(
    cryptoRows,
    cryptoCurrent,
    cryptoGain,
    "USD",
    cryptoCurrentBrl
  );

  updateHeadline(b3Totals, cryptoTotals);
  updateAI(b3Rows, cryptoRows);
};

const addHolding = (event, holdings, key) => {
  event.preventDefault();
  const form = event.target;
  const formData = new FormData(form);
  const entry = {};

  formData.forEach((value, field) => {
    entry[field] = field === "ticker" || field === "symbol" ? value.toUpperCase() : Number(value);
  });

  holdings.push(entry);
  saveHoldings(key, holdings);
  form.reset();
  renderDashboard();
};

const b3Form = document.getElementById("b3-form");
const cryptoForm = document.getElementById("crypto-form");

b3Form.addEventListener("submit", (event) =>
  addHolding(event, b3Holdings, "b3Holdings")
);

cryptoForm.addEventListener("submit", (event) =>
  addHolding(event, cryptoHoldings, "cryptoHoldings")
);

renderDashboard();
