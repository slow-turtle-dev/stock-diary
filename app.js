const LEGACY_STORAGE_KEY = "stock-desk-portfolio";
const DB_NAME = "stock-diary";
const DB_VERSION = 1;
const STORE_NAME = "app-state";
const PORTFOLIO_RECORD_KEY = "portfolio";
const PREFERENCES_RECORD_KEY = "preferences";
const LEGACY_PREFERENCES_KEY = "stock-diary-preferences";
const ALL_BROKERS_ID = "all-brokers";

const stockForm = document.querySelector("#stockForm");
const stockList = document.querySelector("#stockList");
const emptyState = document.querySelector("#emptyState");
const exportBackupButton = document.querySelector("#exportBackupButton");
const importBackupButton = document.querySelector("#importBackupButton");
const importBackupInput = document.querySelector("#importBackupInput");
const resetButton = document.querySelector("#resetButton");
const expandAllButton = document.querySelector("#expandAllButton");
const collapseAllButton = document.querySelector("#collapseAllButton");
const stockFilters = Array.from(document.querySelectorAll(".filter-button"));
const brokerIndicator = document.querySelector("#brokerIndicator");
const brokerButtonList = document.querySelector("#brokerButtonList");
const myStocksBrokerTabs = document.querySelector("#myStocksBrokerTabs");
const brokerEditor = document.querySelector("#brokerEditor");
const brokerEditorInputs = document.querySelector("#brokerEditorInputs");
const brokerEditButton = document.querySelector("#brokerEditButton");
const brokerAddButton = document.querySelector("#brokerAddButton");
const brokerSaveButton = document.querySelector("#brokerSaveButton");
const brokerCancelButton = document.querySelector("#brokerCancelButton");
const savedStockSearch = document.querySelector("#savedStockSearch");
const hubTabs = Array.from(document.querySelectorAll(".hub-tab"));
const valuationSortButtons = Array.from(document.querySelectorAll(".valuation-sort-button"));
const valuationViewTabs = Array.from(document.querySelectorAll(".valuation-view-tab"));
const valuationRefreshButton = document.querySelector("#valuationRefreshButton");
const myStocksViewTabs = Array.from(document.querySelectorAll(".my-stocks-view-tab"));
const myStocksLayoutTabs = Array.from(document.querySelectorAll(".my-stocks-layout-tab"));
const myStocksFilterTabs = Array.from(document.querySelectorAll(".my-stocks-filter-tab"));
const myStocksSortTabs = Array.from(document.querySelectorAll(".my-stocks-sort-tab"));
const portfolioTab = document.querySelector("#portfolioTab");
const myStocksTab = document.querySelector("#myStocksTab");
const valuationTab = document.querySelector("#valuationTab");
const template = document.querySelector("#stockCardTemplate");
const stockSearch = document.querySelector("#stockSearch");
const stockNameField = document.querySelector("#stockName");
const stockSymbolField = document.querySelector("#stockSymbol");
const stockMarketField = document.querySelector("#stockMarket");
const stockCurrencyField = document.querySelector("#stockCurrency");
const stockSharesField = document.querySelector("#stockShares");
const currentPricePreviewField = document.querySelector("#currentPricePreview");
const searchResults = document.querySelector("#searchResults");
const selectedStock = document.querySelector("#selectedStock");
const selectedStockValue = document.querySelector("#selectedStockValue");
const searchHelp = document.querySelector("#searchHelp");
const priceHelp = document.querySelector("#priceHelp");
const duplicateDialog = document.querySelector("#duplicateDialog");
const duplicateDialogMessage = document.querySelector("#duplicateDialogMessage");
const duplicateMergeButton = document.querySelector("#duplicateMergeButton");
const duplicateReplaceButton = document.querySelector("#duplicateReplaceButton");
const duplicateCancelButton = document.querySelector("#duplicateCancelButton");
const toast = document.querySelector("#toast");

const summaryFields = {
  holdingCount: document.querySelector("#holdingCount"),
  krTotalValue: document.querySelector("#krTotalValue"),
  usTotalValue: document.querySelector("#usTotalValue"),
  fxRate: document.querySelector("#fxRate"),
  usTotalValueKrw: document.querySelector("#usTotalValueKrw"),
  portfolioTotalKrw: document.querySelector("#portfolioTotalKrw"),
};

const valuationOverviewFields = {
  count: document.querySelector("#valuationCount"),
  aboveCount: document.querySelector("#valuationAboveCount"),
  belowCount: document.querySelector("#valuationBelowCount"),
  empty: document.querySelector("#valuationOverviewEmpty"),
  list: document.querySelector("#valuationOverviewList"),
  grid: document.querySelector("#valuationOverviewGrid"),
};

const myStocksFields = {
  empty: document.querySelector("#myStocksEmpty"),
  rail: document.querySelector("#myStocksRail"),
  grid: document.querySelector("#myStocksGrid"),
};

let stocks = [];
let selectedCatalogStock = null;
let stockCatalog = [];
let isCatalogLoaded = false;
let priceTickerId = null;
let aliasDictionary = {};
const liveQuoteStore = new Map();
let lastSavedValuationStockId = null;
let lastValuationStatusMessage = "저장됨";
let activeDetailStockId = null;
let activeDetailPeriod = "month";
const detailHistoryStore = new Map();
let currentFxRate = null;
let currentFxMeta = null;
const expandedStockIds = new Set();
let activeStockFilter = "all";
let activeSavedSearchQuery = "";
let activeHubTab = "portfolio";
let activeValuationSort = "difference_desc";
let activeValuationView = "cards";
let activeMyStocksView = "cards";
let activeMyStocksColumns = 3;
let activeMyStocksFilter = "all";
let activeMyStocksSort = "value_desc";
let brokers = [{ id: "broker-default", name: "A 증권사" }];
let activeBrokerId = "broker-default";
let isEditingBrokerName = false;
let brokerDrafts = [];
let storageReady = false;
let databasePromise = null;
let duplicateDialogResolver = null;
let toastTimerId = null;
let pendingRenderAfterInput = false;
let lastBrokerTouchSelectAt = 0;

const MAX_HISTORY_POINTS = 24;
const DEFAULT_PREFERENCES = {
  hubTab: "portfolio",
  stockFilter: "all",
  valuationSort: "difference_desc",
  valuationView: "cards",
  myStocksView: "cards",
  myStocksColumns: 3,
  myStocksFilter: "all",
  myStocksSort: "value_desc",
  brokers: [{ id: "broker-default", name: "A 증권사" }],
  activeBrokerId: "broker-default",
};

function normalizeStoredStock(stock) {
  const normalizedFairPrice =
    typeof stock.previousFairPrice === "number"
      ? stock.previousFairPrice
      : typeof stock.fairPrice === "number"
        ? stock.fairPrice
        : null;
  const normalizedTargetPrice =
    typeof stock.previousTargetPrice === "number"
      ? stock.previousTargetPrice
      : typeof stock.targetPrice === "number"
        ? stock.targetPrice
        : null;
  const normalizedBuyPlanShares =
    typeof stock.previousBuyPlanShares === "number"
      ? stock.previousBuyPlanShares
      : typeof stock.buyPlanShares === "number"
        ? stock.buyPlanShares
        : typeof stock.previousBuyPlanPrice === "number"
          ? stock.previousBuyPlanPrice
          : typeof stock.buyPlanPrice === "number"
            ? stock.buyPlanPrice
            : null;
  const normalizedSellPlanShares =
    typeof stock.previousSellPlanShares === "number"
      ? stock.previousSellPlanShares
      : typeof stock.sellPlanShares === "number"
        ? stock.sellPlanShares
        : typeof stock.previousSellPlanPrice === "number"
          ? stock.previousSellPlanPrice
          : typeof stock.sellPlanPrice === "number"
            ? stock.sellPlanPrice
            : null;

  return {
    ...stock,
    fairPrice: null,
    sharesByBroker: normalizeSharesByBroker(stock.sharesByBroker),
    previousFairPrice: normalizedFairPrice,
    targetPrice: null,
    previousTargetPrice: normalizedTargetPrice,
    buyPlanShares: null,
    previousBuyPlanShares: normalizedBuyPlanShares,
    sellPlanShares: null,
    previousSellPlanShares: normalizedSellPlanShares,
    priceHistory: Array.isArray(stock.priceHistory) ? stock.priceHistory : [],
    fairPriceHistory: Array.isArray(stock.fairPriceHistory) ? stock.fairPriceHistory : [],
    targetPriceHistory: Array.isArray(stock.targetPriceHistory) ? stock.targetPriceHistory : [],
  };
}

function isIndexedDbAvailable() {
  return typeof window.indexedDB !== "undefined";
}

function openDatabase() {
  if (!isIndexedDbAvailable()) {
    return Promise.reject(new Error("IndexedDB is not available."));
  }

  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        reject(request.error || new Error("Failed to open IndexedDB."));
      };

      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME, { keyPath: "key" });
        }
      };

      request.onsuccess = () => {
        resolve(request.result);
      };
    });
  }

  return databasePromise;
}

async function readPortfolioFromIndexedDb() {
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(PORTFOLIO_RECORD_KEY);

    request.onerror = () => {
      reject(request.error || new Error("Failed to read portfolio."));
    };

    request.onsuccess = () => {
      resolve(request.result?.value || []);
    };
  });
}

async function readPreferencesFromIndexedDb() {
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(PREFERENCES_RECORD_KEY);

    request.onerror = () => {
      reject(request.error || new Error("Failed to read preferences."));
    };

    request.onsuccess = () => {
      resolve(request.result?.value || null);
    };
  });
}

async function writePortfolioToIndexedDb(nextStocks) {
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => {
      reject(transaction.error || new Error("Failed to save portfolio."));
    };

    store.put({
      key: PORTFOLIO_RECORD_KEY,
      value: nextStocks,
      updatedAt: Date.now(),
    });
  });
}

async function writePreferencesToIndexedDb(preferences) {
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => {
      reject(transaction.error || new Error("Failed to save preferences."));
    };

    store.put({
      key: PREFERENCES_RECORD_KEY,
      value: preferences,
      updatedAt: Date.now(),
    });
  });
}

function loadStocksFromLegacyStorage() {
  try {
    const saved = localStorage.getItem(LEGACY_STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

function removeLegacyStorage() {
  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Ignore legacy cleanup failures and continue with IndexedDB state.
  }
}

function loadLegacyPreferences() {
  try {
    const saved = localStorage.getItem(LEGACY_PREFERENCES_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

function saveLegacyPreferences(preferences) {
  try {
    localStorage.setItem(LEGACY_PREFERENCES_KEY, JSON.stringify(preferences));
  } catch {
    // Ignore local fallback write failures.
  }
}

async function loadStocks() {
  const normalizeList = (items) =>
    (Array.isArray(items) ? items : []).map(normalizeStoredStock);

  if (!isIndexedDbAvailable()) {
    return normalizeList(loadStocksFromLegacyStorage());
  }

  try {
    const saved = await readPortfolioFromIndexedDb();
    if (Array.isArray(saved) && saved.length) {
      return normalizeList(saved);
    }

    const legacyStocks = normalizeList(loadStocksFromLegacyStorage());
    if (legacyStocks.length) {
      await writePortfolioToIndexedDb(legacyStocks);
      removeLegacyStorage();
    }
    return legacyStocks;
  } catch (error) {
    console.error(error);
    return normalizeList(loadStocksFromLegacyStorage());
  }
}

async function saveStocks() {
  if (!isIndexedDbAvailable()) {
    localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(stocks));
    return;
  }

  try {
    await writePortfolioToIndexedDb(stocks);
    removeLegacyStorage();
  } catch (error) {
    console.error(error);
    localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(stocks));
  }
}

function persistStocks() {
  return saveStocks().catch((error) => {
    console.error(error);
  });
}

async function loadPreferences() {
  if (!isIndexedDbAvailable()) {
    return {
      ...DEFAULT_PREFERENCES,
      ...(loadLegacyPreferences() || {}),
    };
  }

  try {
    const saved = await readPreferencesFromIndexedDb();
    if (!saved) {
      const legacyPreferences = loadLegacyPreferences();
      if (legacyPreferences) {
        await writePreferencesToIndexedDb({
          ...DEFAULT_PREFERENCES,
          ...legacyPreferences,
        });
      }
    }

    return {
      ...DEFAULT_PREFERENCES,
      ...(saved || loadLegacyPreferences() || {}),
    };
  } catch (error) {
    console.error(error);
    return {
      ...DEFAULT_PREFERENCES,
      ...(loadLegacyPreferences() || {}),
    };
  }
}

function applyPreferences(preferences) {
  activeHubTab = preferences.hubTab || DEFAULT_PREFERENCES.hubTab;
  activeStockFilter = preferences.stockFilter || DEFAULT_PREFERENCES.stockFilter;
  activeValuationSort = preferences.valuationSort || DEFAULT_PREFERENCES.valuationSort;
  activeValuationView = preferences.valuationView || DEFAULT_PREFERENCES.valuationView;
  activeMyStocksView = preferences.myStocksView || DEFAULT_PREFERENCES.myStocksView;
  activeMyStocksColumns = Number(preferences.myStocksColumns) || DEFAULT_PREFERENCES.myStocksColumns;
  activeMyStocksFilter = preferences.myStocksFilter || DEFAULT_PREFERENCES.myStocksFilter;
  activeMyStocksSort = preferences.myStocksSort || DEFAULT_PREFERENCES.myStocksSort;
  brokers = normalizeBrokerList(preferences.brokers, preferences.brokerName);
  activeBrokerId =
    typeof preferences.activeBrokerId === "string" &&
    brokers.some((broker) => broker.id === preferences.activeBrokerId)
      ? preferences.activeBrokerId
      : brokers[0].id;
}

function collectPreferences() {
  return {
    hubTab: activeHubTab,
    stockFilter: activeStockFilter,
    valuationSort: activeValuationSort,
    valuationView: activeValuationView,
    myStocksView: activeMyStocksView,
    myStocksColumns: activeMyStocksColumns,
    myStocksFilter: activeMyStocksFilter,
    myStocksSort: activeMyStocksSort,
    brokers,
    activeBrokerId,
  };
}

function persistPreferences() {
  if (!storageReady) {
    return;
  }

  const preferences = collectPreferences();
  saveLegacyPreferences(preferences);

  if (!isIndexedDbAvailable()) {
    return;
  }

  writePreferencesToIndexedDb(preferences).catch((error) => {
    console.error(error);
  });
}

function createBackupPayload() {
  return {
    app: "StockDiary",
    version: 1,
    exportedAt: new Date().toISOString(),
    portfolio: stocks,
    preferences: collectPreferences(),
  };
}

function downloadJsonBackup() {
  const payload = createBackupPayload();
  const date = new Date().toISOString().slice(0, 10);
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = `stock-diary-backup-${date}.json`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  showToast("백업 JSON을 내보냈습니다.");
}

function parseBackupPayload(payload) {
  if (!payload || typeof payload !== "object") {
    throw new Error("올바른 백업 파일이 아닙니다.");
  }

  const portfolio = Array.isArray(payload.portfolio)
    ? payload.portfolio
    : Array.isArray(payload.stocks)
      ? payload.stocks
      : null;

  if (!portfolio) {
    throw new Error("백업 파일에서 종목 데이터를 찾을 수 없습니다.");
  }

  return {
    portfolio: portfolio.map(normalizeStoredStock),
    preferences: {
      ...DEFAULT_PREFERENCES,
      ...(payload.preferences || {}),
    },
  };
}

async function importJsonBackup(file) {
  if (!file) {
    return;
  }

  try {
    const parsed = parseBackupPayload(JSON.parse(await file.text()));
    const confirmed = window.confirm("현재 앱 데이터를 백업 파일 내용으로 교체할까요?");
    if (!confirmed) {
      return;
    }

    stocks = parsed.portfolio;
    applyPreferences(parsed.preferences);
    await saveStocks();
    persistPreferences();
    render();
    refreshQuotes();
    showToast("백업 JSON을 불러왔습니다.");
  } catch (error) {
    console.error(error);
    window.alert(error instanceof Error ? error.message : "백업 파일을 불러오지 못했습니다.");
  } finally {
    if (importBackupInput) {
      importBackupInput.value = "";
    }
  }
}

function createHistoryPoint(value) {
  return {
    timestamp: Date.now(),
    value,
  };
}

function isEditableField(element) {
  return (
    element instanceof HTMLInputElement &&
    !element.readOnly &&
    !element.disabled &&
    element.type !== "hidden"
  );
}

function isUserEditingInput() {
  return isEditableField(document.activeElement);
}

function requestRenderAfterInput() {
  if (isUserEditingInput()) {
    pendingRenderAfterInput = true;
    return;
  }

  pendingRenderAfterInput = false;
  render();
}

function createBrokerId() {
  return `broker-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeBrokerList(rawBrokers, fallbackName) {
  if (Array.isArray(rawBrokers) && rawBrokers.length) {
    const normalized = rawBrokers
      .map((broker, index) => {
        const name = typeof broker?.name === "string" ? broker.name.trim() : "";
        if (!name) {
          return null;
        }

        return {
          id:
            typeof broker?.id === "string" && broker.id.trim()
              ? broker.id.trim()
              : `broker-${index + 1}`,
          name,
        };
      })
      .filter(Boolean);

    if (normalized.length) {
      return normalized;
    }
  }

  const legacyName =
    typeof fallbackName === "string" && fallbackName.trim() ? fallbackName.trim() : "A 증권사";
  return [{ id: "broker-default", name: legacyName }];
}

function getActiveBroker() {
  return brokers.find((broker) => broker.id === activeBrokerId) || brokers[0] || null;
}

function selectBroker(brokerId) {
  activeBrokerId = brokerId;
  persistPreferences();
  render();

  if (brokerId === ALL_BROKERS_ID) {
    showToast("모든 증권사 합산 기준으로 표시합니다.");
    return;
  }

  const activeBroker = getActiveBroker();
  if (activeBroker) {
    showToast(`현재 저장된 수량 데이터는 ${activeBroker.name} 기준입니다.`);
  }
}

function handleBrokerButtonSelect(event, brokerId) {
  if (event?.type === "pointerup" && event.pointerType !== "mouse") {
    event.preventDefault();
    lastBrokerTouchSelectAt = Date.now();
    selectBroker(brokerId);
    return;
  }

  if (event?.type === "click" && Date.now() - lastBrokerTouchSelectAt < 350) {
    return;
  }

  selectBroker(brokerId);
}

function ensureBrokerSelectionForTab(tabId) {
  if (tabId !== "portfolio") {
    return;
  }

  if (activeBrokerId === ALL_BROKERS_ID) {
    activeBrokerId = getPrimaryBrokerId();
    persistPreferences();
  }
}

function renderBrokerSelectionButtons(container) {
  if (!container) {
    return;
  }

  container.innerHTML = "";
  const includeAllOption = container === myStocksBrokerTabs;

  if (includeAllOption) {
    const allButton = document.createElement("button");
    allButton.type = "button";
    allButton.className = "broker-indicator-button";
    allButton.textContent = "전체";
    allButton.classList.toggle("is-active", activeBrokerId === ALL_BROKERS_ID);
    allButton.addEventListener("pointerup", (event) => {
      handleBrokerButtonSelect(event, ALL_BROKERS_ID);
    });
    allButton.addEventListener("click", (event) => {
      handleBrokerButtonSelect(event, ALL_BROKERS_ID);
    });
    container.append(allButton);
  }

  brokers.forEach((broker) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "broker-indicator-button";
    button.textContent = broker.name;
    button.classList.toggle("is-active", broker.id === activeBrokerId);
    button.addEventListener("pointerup", (event) => {
      handleBrokerButtonSelect(event, broker.id);
    });
    button.addEventListener("click", (event) => {
      handleBrokerButtonSelect(event, broker.id);
    });
    container.append(button);
  });
}

function renderBrokerControls() {
  if (
    !brokerButtonList ||
    !brokerEditor ||
    !brokerEditorInputs ||
    !brokerEditButton ||
    !brokerAddButton ||
    !brokerSaveButton ||
    !brokerCancelButton
  ) {
    return;
  }

  brokerButtonList.hidden = isEditingBrokerName;
  brokerEditor.hidden = !isEditingBrokerName;
  brokerEditButton.hidden = isEditingBrokerName;
  brokerAddButton.hidden = !isEditingBrokerName;
  brokerSaveButton.hidden = !isEditingBrokerName;
  brokerCancelButton.hidden = !isEditingBrokerName;

  brokerButtonList.innerHTML = "";
  brokerEditorInputs.innerHTML = "";
  renderBrokerSelectionButtons(myStocksBrokerTabs);

  if (!isEditingBrokerName) {
    renderBrokerSelectionButtons(brokerButtonList);
    return;
  }

  brokerDrafts.forEach((draft, index) => {
    const input = document.createElement("input");
    input.type = "text";
    input.className = "broker-indicator-input";
    input.maxLength = 24;
    input.placeholder = index < brokers.length ? "증권사 이름" : "새 증권사 이름";
    input.value = draft.name;
    input.addEventListener("input", (event) => {
      brokerDrafts[index].name = event.target.value;
    });
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        saveBrokerDrafts();
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        setBrokerEditingState(false);
      }
    });
    brokerEditorInputs.append(input);
  });

  const firstInput = brokerEditorInputs.querySelector("input");
  if (firstInput) {
    window.requestAnimationFrame(() => {
      firstInput.focus();
      firstInput.select();
    });
  }
}

function setBrokerEditingState(nextEditing) {
  isEditingBrokerName = nextEditing;
  brokerDrafts = nextEditing ? brokers.map((broker) => ({ ...broker })) : [];

  if (brokerIndicator) {
    brokerIndicator.classList.toggle("is-editing", nextEditing);
  }

  renderBrokerControls();
}

function addBrokerDraft() {
  brokerDrafts = [...brokerDrafts, { id: createBrokerId(), name: "" }];
  renderBrokerControls();
}

function saveBrokerDrafts() {
  const trimmedDrafts = brokerDrafts.map((draft) => ({
    ...draft,
    name: draft.name.trim(),
  }));

  const hasEmptyExistingName = trimmedDrafts.some((draft, index) => index < brokers.length && !draft.name);
  if (hasEmptyExistingName) {
    window.alert("기존 증권사 이름은 비워둘 수 없습니다.");
    renderBrokerControls();
    return;
  }

  const nextBrokers = trimmedDrafts.filter((draft, index) => index < brokers.length || draft.name);
  if (!nextBrokers.length) {
    window.alert("최소 한 개의 증권사 이름이 필요합니다.");
    renderBrokerControls();
    return;
  }

  brokers = nextBrokers.map((broker) => ({
    id: broker.id,
    name: broker.name,
  }));

  if (!brokers.some((broker) => broker.id === activeBrokerId)) {
    activeBrokerId = brokers[0].id;
  }

  persistPreferences();
  setBrokerEditingState(false);
  render();
  showToast("증권사 목록을 저장했습니다.");
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    return;
  }

  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./service-worker.js")
      .then((registration) => {
        registration.update().catch(() => {
          // Ignore update check failures and keep the current service worker.
        });
      })
      .catch((error) => {
        console.error("Service worker registration failed:", error);
      });
  });
}

function createStockId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `stock-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function getHoldingValueInKrw(metrics) {
  if (metrics.currency === "USD") {
    return typeof currentFxRate === "number" ? metrics.value * currentFxRate : null;
  }

  if (metrics.currency === "KRW") {
    return metrics.value;
  }

  return null;
}

function getMyStockCurrentPriceClass(stock, currentPrice) {
  const fairPrice = stock.previousFairPrice;
  const targetPrice = stock.previousTargetPrice;

  if (typeof targetPrice === "number" && currentPrice > targetPrice) {
    return "is-loss";
  }

  if (typeof fairPrice === "number" && currentPrice < fairPrice) {
    return "is-profit";
  }

  return "";
}

function getPeriodCutoff(period) {
  const now = Date.now();
  if (period === "week") {
    return now - 7 * 24 * 60 * 60 * 1000;
  }
  if (period === "month") {
    return now - 31 * 24 * 60 * 60 * 1000;
  }
  return now - 370 * 24 * 60 * 60 * 1000;
}

function trimHistory(history) {
  return history.slice(-MAX_HISTORY_POINTS);
}

function appendHistory(history, value) {
  if (typeof value !== "number") {
    return history;
  }

  const nextPoint = createHistoryPoint(value);
  const lastPoint = history[history.length - 1];
  if (lastPoint && lastPoint.value === value) {
    return history;
  }

  return trimHistory([...history, nextPoint]);
}

function getStockLabel(stock) {
  return `${stock.symbol} [${stock.name}]`;
}

function getQuoteKey(stock) {
  return `${stock.market}:${stock.symbol}`;
}

function isSameStock(left, right) {
  return left.symbol === right.symbol && left.market === right.market;
}

function getCurrencyForMarket(market) {
  return ["NASDAQ", "NYSE", "AMEX", "ETF/US"].includes(market) ? "USD" : "KRW";
}

function matchesStockFilter(stock, filter) {
  if (filter === "all") {
    return true;
  }

  const isForeign = ["NASDAQ", "NYSE", "AMEX", "ETF/US"].includes(stock.market);
  if (filter === "foreign") {
    return isForeign;
  }

  if (filter === "domestic") {
    return !isForeign;
  }

  return true;
}

function matchesSavedSearch(stock, query) {
  if (!query) {
    return true;
  }

  const haystacks = [
    stock.symbol,
    stock.name,
    `${stock.symbol} ${stock.name}`,
    `${stock.symbol} ${stock.market}`,
  ];

  return haystacks.some((value) => normalizeSearchTerm(value).includes(query));
}

function setSearchHelp(message) {
  searchHelp.textContent = message;
}

function showToast(message) {
  if (!toast) {
    return;
  }

  toast.textContent = message;
  toast.hidden = false;
  toast.classList.add("is-visible");

  if (toastTimerId) {
    window.clearTimeout(toastTimerId);
  }

  toastTimerId = window.setTimeout(() => {
    toast.classList.remove("is-visible");
    window.setTimeout(() => {
      toast.hidden = true;
    }, 180);
  }, 1800);
}

function formatCurrency(value, currency = "KRW") {
  const locale = currency === "USD" ? "en-US" : "ko-KR";
  const maximumFractionDigits = currency === "USD" ? 2 : 0;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits,
  }).format(value);
}

function formatNumber(value) {
  return new Intl.NumberFormat("ko-KR", {
    maximumFractionDigits: 4,
  }).format(value);
}

function normalizeSearchTerm(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[\[\](){}·.,/\\'"`_-]/g, "");
}

function formatMaybeCurrency(value, currency) {
  return typeof value === "number" ? formatCurrency(value, currency) : "-";
}

function formatMaybeShares(value) {
  return typeof value === "number" ? `${formatNumber(value)}주` : "-";
}

function formatDifference(value, currency) {
  if (typeof value !== "number") {
    return "-";
  }

  const prefix = value > 0 ? "+" : "";
  return `${prefix}${formatCurrency(value, currency)}`;
}

function formatPercent(value) {
  if (typeof value !== "number") {
    return "-";
  }

  const prefix = value > 0 ? "+" : "";
  return `${prefix}${value.toFixed(2)}%`;
}

function formatFxRate(value) {
  if (typeof value !== "number") {
    return "₩-";
  }

  return `₩${new Intl.NumberFormat("ko-KR", {
    maximumFractionDigits: 2,
  }).format(value)}`;
}

function toPriceNumber(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseSharesValue(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return null;
  }

  return parsed;
}

function formatTimestamp(timestamp, period = "month") {
  const date = new Date(timestamp);
  return new Intl.DateTimeFormat("ko-KR", {
    month: "numeric",
    ...(period === "year" ? {} : { day: "numeric" }),
  }).format(date);
}

function getFilteredValuationHistory(history, period) {
  const filtered = (history || []).filter(
    (point) =>
      typeof point?.value === "number" &&
      typeof point?.timestamp === "number" &&
      point.timestamp >= getPeriodCutoff(period)
  );

  if (period !== "year") {
    return filtered;
  }

  const grouped = new Map();
  filtered.forEach((point) => {
    const date = new Date(point.timestamp);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    grouped.set(key, point);
  });

  return Array.from(grouped.values());
}

function hashString(value) {
  let hash = 0;

  for (const char of value) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }

  return hash;
}

function roundPriceByCurrency(value, currency) {
  if (currency === "USD") {
    return Math.max(1, Number(value.toFixed(2)));
  }

  if (value < 1000) {
    return Math.max(100, Math.round(value / 10) * 10);
  }

  if (value < 50000) {
    return Math.max(100, Math.round(value / 50) * 50);
  }

  return Math.max(100, Math.round(value / 100) * 100);
}

function getInitialMockPrice(stock) {
  const seed = hashString(`${stock.market}:${stock.symbol}`);
  const currency = getCurrencyForMarket(stock.market);

  if (currency === "USD") {
    const price = 15 + (seed % 45000) / 100;
    return roundPriceByCurrency(price, currency);
  }

  const price = 5000 + (seed % 295000);
  return roundPriceByCurrency(price, currency);
}

function getMockPrice(stock, timestamp = Date.now()) {
  const currency = stock.currency || getCurrencyForMarket(stock.market);
  const anchorPrice = stock.basePrice || getInitialMockPrice(stock);
  const seed = hashString(`${stock.symbol}:${stock.market}`);
  const minuteWave = Math.sin(timestamp / 60000 + seed / 50) * 0.018;
  const shortWave = Math.cos(timestamp / 7000 + seed / 20) * 0.007;
  const microWave = Math.sin(timestamp / 2500 + seed / 8) * 0.0035;
  const drift = minuteWave + shortWave + microWave;
  return roundPriceByCurrency(anchorPrice * (1 + drift), currency);
}

function getLatestQuote(stock) {
  return liveQuoteStore.get(getQuoteKey(stock)) || null;
}

function getCurrentPrice(stock) {
  const quote = getLatestQuote(stock);
  if (quote?.price) {
    return quote.price;
  }

  return getMockPrice(stock);
}

function normalizeSharesByBroker(rawSharesByBroker) {
  if (!rawSharesByBroker || typeof rawSharesByBroker !== "object") {
    return {};
  }

  return Object.fromEntries(
    Object.entries(rawSharesByBroker).filter(([, value]) => Number.isFinite(value) && value >= 0)
  );
}

function getPrimaryBrokerId() {
  return brokers[0]?.id || "broker-default";
}

function getBrokerShares(stock, brokerId = activeBrokerId) {
  if (brokerId === ALL_BROKERS_ID) {
    return getTotalShares(stock);
  }

  const sharesByBroker = normalizeSharesByBroker(stock.sharesByBroker);
  if (typeof sharesByBroker[brokerId] === "number") {
    return sharesByBroker[brokerId];
  }

  if (typeof stock.shares === "number" && brokerId === getPrimaryBrokerId()) {
    return stock.shares;
  }

  return 0;
}

function getTotalShares(stock) {
  const sharesByBroker = normalizeSharesByBroker(stock.sharesByBroker);
  const brokerShareValues = Object.values(sharesByBroker);
  if (brokerShareValues.length) {
    return brokerShareValues.reduce((total, value) => total + value, 0);
  }

  return typeof stock.shares === "number" ? stock.shares : 0;
}

function setBrokerShares(stock, brokerId, shares) {
  const sharesByBroker = {
    ...normalizeSharesByBroker(stock.sharesByBroker),
    [brokerId]: shares,
  };

  const primaryBrokerId = getPrimaryBrokerId();
  const primaryShares =
    typeof sharesByBroker[primaryBrokerId] === "number"
      ? sharesByBroker[primaryBrokerId]
      : typeof stock.shares === "number"
        ? stock.shares
        : 0;

  return {
    ...stock,
    sharesByBroker,
    shares: primaryShares,
  };
}

function hasActiveBrokerShares(stock) {
  return getBrokerShares(stock) > 0;
}

function getCurrentSource(stock) {
  const quote = getLatestQuote(stock);
  if (quote?.price) {
    return quote.source || "API";
  }

  return "모의";
}

function calculateMetrics(stock) {
  const currency = stock.currency || getCurrencyForMarket(stock.market);
  const currentPrice = getCurrentPrice(stock);
  const shares = getBrokerShares(stock);
  const value = shares * currentPrice;

  return {
    currency,
    currentPrice,
    shares,
    value,
    source: getCurrentSource(stock),
    asOf: getLatestQuote(stock)?.asOf || null,
  };
}

function setSignedValue(element, value, formatter = formatCurrency) {
  element.textContent = formatter(value);
  element.classList.remove("is-profit", "is-loss");

  if (value > 0) {
    element.classList.add("is-profit");
  } else if (value < 0) {
    element.classList.add("is-loss");
  }
}

function buildChartSvg(stock, currency, period) {
  const svgWidth = 760;
  const svgHeight = 260;
  const padding = { top: 18, right: 18, bottom: 34, left: 18 };
  const usableWidth = svgWidth - padding.left - padding.right;
  const usableHeight = svgHeight - padding.top - padding.bottom;
  const cutoff = getPeriodCutoff(period);
  const historyKey = `${stock.id}:${period}`;
  const currentHistory = [...(detailHistoryStore.get(historyKey) || [])];
  const latestCurrentPrice = getCurrentPrice(stock);
  if (typeof latestCurrentPrice === "number") {
    currentHistory.push(createHistoryPoint(latestCurrentPrice));
  }

  const series = [
    { key: "priceHistory", color: "#0f766e", points: currentHistory },
    { key: "fairPriceHistory", color: "#b45309" },
    { key: "targetPriceHistory", color: "#2563eb" },
  ].map((item) => ({
    ...item,
    points:
      item.points ||
      getFilteredValuationHistory(stock[item.key] || [], period),
  }));

  const allPoints = series.flatMap((item) => item.points);
  if (allPoints.length < 2) {
    return { svg: "", hasEnoughData: false };
  }

  const timestamps = allPoints.map((point) => point.timestamp);
  const values = allPoints.map((point) => point.value);
  const minTime = Math.min(...timestamps);
  const maxTime = Math.max(...timestamps);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const timeRange = maxTime - minTime || 1;
  const valueRange = maxValue - minValue || 1;

  const yTicks = Array.from({ length: 4 }, (_, index) => minValue + (valueRange / 3) * index);
  const gridLines = yTicks
    .map((tickValue) => {
      const y =
        padding.top + usableHeight - ((tickValue - minValue) / valueRange) * usableHeight;
      return `<line x1="${padding.left}" y1="${y}" x2="${svgWidth - padding.right}" y2="${y}" stroke="rgba(31,29,27,0.08)" stroke-width="1" />`;
    })
    .join("");

  const axisLabels = [minTime, minTime + timeRange / 2, maxTime]
    .map((tickTime) => {
      const x = padding.left + ((tickTime - minTime) / timeRange) * usableWidth;
      return `<text x="${x}" y="${svgHeight - 10}" fill="#6b655e" font-size="11" text-anchor="middle">${formatTimestamp(
        tickTime
        , period
      )}</text>`;
    })
    .join("");

  const valueLabels = [maxValue, minValue]
    .map((tickValue, index) => {
      const y = index === 0 ? padding.top + 10 : svgHeight - padding.bottom + 4;
      return `<text x="${padding.left}" y="${y}" fill="#6b655e" font-size="11">${formatCurrency(
        tickValue,
        currency
      )}</text>`;
    })
    .join("");

  const pathMarkup = series
    .filter((item) => item.points.length > 0)
    .map((item) => {
      const points = item.points
        .map((point) => {
          const x = padding.left + ((point.timestamp - minTime) / timeRange) * usableWidth;
          const y =
            padding.top + usableHeight - ((point.value - minValue) / valueRange) * usableHeight;
          return `${x},${y}`;
        })
        .join(" ");

      const circles = item.points
        .map((point) => {
          const x = padding.left + ((point.timestamp - minTime) / timeRange) * usableWidth;
          const y =
            padding.top + usableHeight - ((point.value - minValue) / valueRange) * usableHeight;
          return `<circle cx="${x}" cy="${y}" r="3.5" fill="${item.color}" />`;
        })
        .join("");

      return `<polyline fill="none" stroke="${item.color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${points}" />${circles}`;
    })
    .join("");

  return {
    hasEnoughData: true,
    svg: `
      <svg viewBox="0 0 ${svgWidth} ${svgHeight}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
        ${gridLines}
        ${pathMarkup}
        ${axisLabels}
        ${valueLabels}
      </svg>
    `,
  };
}

function renderSummary() {
  const totals = stocks.reduce(
    (accumulator, stock) => {
      const currency = stock.currency || getCurrencyForMarket(stock.market);
      const currentPrice = getCurrentPrice(stock);
      const totalValue = getTotalShares(stock) * currentPrice;

      if (currency === "USD") {
        accumulator.usValue += totalValue;
      } else {
        accumulator.krValue += totalValue;
      }
      return accumulator;
    },
    { krValue: 0, usValue: 0 }
  );

  const usValueKrw =
    typeof currentFxRate === "number" ? totals.usValue * currentFxRate : 0;
  const portfolioTotalKrw = totals.krValue + usValueKrw;

  summaryFields.holdingCount.textContent = `${stocks.length}개`;
  summaryFields.krTotalValue.textContent = formatCurrency(totals.krValue, "KRW");
  summaryFields.usTotalValue.textContent = formatCurrency(totals.usValue, "USD");
  summaryFields.fxRate.textContent = formatFxRate(currentFxRate);
  summaryFields.usTotalValueKrw.textContent = formatCurrency(usValueKrw, "KRW");
  summaryFields.portfolioTotalKrw.textContent = formatCurrency(portfolioTotalKrw, "KRW");

  if (currentFxMeta?.asOf) {
    summaryFields.fxRate.title = `${currentFxMeta.source} ${currentFxMeta.asOf}`;
  }
}

function createStockCard(stock) {
  const fragment = template.content.cloneNode(true);
  const card = fragment.querySelector(".stock-card");
  const metrics = calculateMetrics(stock);
  const isExpanded = expandedStockIds.has(stock.id);

  fragment.querySelector(".stock-name").textContent = stock.name;
  fragment.querySelector(".stock-symbol").textContent = `${stock.symbol} · ${stock.market}`;
  fragment.querySelector(".compact-shares").textContent = `${formatNumber(metrics.shares)}주`;
  fragment.querySelector(".compact-current").textContent = formatCurrency(
    metrics.currentPrice,
    metrics.currency
  );
  fragment.querySelector(".compact-value").textContent = formatCurrency(
    metrics.value,
    metrics.currency
  );
  fragment.querySelector(".compact-fair").textContent = `적정 ${formatMaybeCurrency(
    stock.previousFairPrice,
    metrics.currency
  )}`;
  fragment.querySelector(".compact-target").textContent = `목표 ${formatMaybeCurrency(
    stock.previousTargetPrice,
    metrics.currency
  )}`;
  fragment.querySelector(".compact-buy-plan").textContent = `매수 ${formatMaybeShares(
    stock.previousBuyPlanShares
  )}`;
  fragment.querySelector(".compact-sell-plan").textContent = `매도 ${formatMaybeShares(
    stock.previousSellPlanShares
  )}`;
  fragment.querySelector(".metric-shares").textContent = `${formatNumber(metrics.shares)}주`;
  fragment.querySelector(".metric-current").innerHTML = `${formatCurrency(
    metrics.currentPrice,
    metrics.currency
  )}<span class="price-tick">${metrics.source === "모의" ? "모의" : "API"}</span>`;
  fragment.querySelector(".metric-value").textContent = formatCurrency(
    metrics.value,
    metrics.currency
  );

  const returnElement = fragment.querySelector(".metric-return");
  returnElement.textContent = metrics.asOf
    ? `기준일 ${metrics.asOf}`
    : "모의 가격 표시 중";
  returnElement.classList.remove("is-profit", "is-loss");

  fragment.querySelector(".metric-previous-fair").textContent = formatMaybeCurrency(
    stock.previousFairPrice,
    metrics.currency
  );
  fragment.querySelector(".metric-previous-target").textContent = formatMaybeCurrency(
    stock.previousTargetPrice,
    metrics.currency
  );
  fragment.querySelector(".metric-previous-buy-plan").textContent = formatMaybeShares(
    stock.previousBuyPlanShares
  );
  fragment.querySelector(".metric-previous-sell-plan").textContent = formatMaybeShares(
    stock.previousSellPlanShares
  );
  const sharesInput = fragment.querySelector(".input-shares");
  const fairInput = fragment.querySelector(".input-fair-price");
  const targetInput = fragment.querySelector(".input-target-price");
  const buyPlanInput = fragment.querySelector(".input-buy-plan-price");
  const sellPlanInput = fragment.querySelector(".input-sell-plan-price");
  const valuationStatus = fragment.querySelector(".valuation-status");
  const detailPanel = fragment.querySelector(".detail-panel");
  const detailChart = fragment.querySelector(".detail-chart");
  const chartEmpty = fragment.querySelector(".chart-empty");
  const periodButtons = Array.from(fragment.querySelectorAll(".period-button"));
  const valuationForm = fragment.querySelector(".valuation-form");
  const expandedContent = fragment.querySelector(".expanded-content");
  const metricsGrid = fragment.querySelector(".metrics-grid");
  const cardFooter = fragment.querySelector(".card-footer");
  const detailButton = fragment.querySelector(".detail-button");
  const compactSummary = fragment.querySelector(".compact-summary");
  const collapseButton = fragment.querySelector(".collapse-button");
  const deleteButton = fragment.querySelector(".delete-button");
  const applyPlanButton = fragment.querySelector(".apply-plan-button");

  sharesInput.value = String(metrics.shares);

  compactSummary.hidden = isExpanded;
  expandedContent.hidden = !isExpanded;
  metricsGrid.hidden = !isExpanded;
  cardFooter.hidden = !isExpanded;
  valuationForm.hidden = !isExpanded;
  detailButton.hidden = !isExpanded;
  detailPanel.hidden = !isExpanded || activeDetailStockId !== stock.id;
  detailButton.textContent = activeDetailStockId === stock.id ? "상세닫기" : "상세보기";
  collapseButton.textContent = isExpanded ? "접기" : "펼치기";

  if (isExpanded && activeDetailStockId === stock.id) {
    periodButtons.forEach((button) => {
      button.classList.toggle("is-active", button.dataset.period === activeDetailPeriod);
      button.addEventListener("click", async () => {
        activeDetailPeriod = button.dataset.period;
        await loadDetailHistory(stock, activeDetailPeriod);
        render();
      });
    });

    const chart = buildChartSvg(stock, metrics.currency, activeDetailPeriod);
    if (chart.hasEnoughData) {
      detailChart.innerHTML = chart.svg.replace(/^<svg[^>]*>|<\/svg>$/g, "");
      chartEmpty.hidden = true;
    } else {
      detailChart.innerHTML = "";
      chartEmpty.hidden = false;
    }
  }

  if (lastSavedValuationStockId === stock.id) {
    valuationStatus.hidden = false;
    valuationStatus.textContent = lastValuationStatusMessage;
  }

  collapseButton.addEventListener("click", () => {
    if (expandedStockIds.has(stock.id)) {
      expandedStockIds.delete(stock.id);
      if (activeDetailStockId === stock.id) {
        activeDetailStockId = null;
      }
    } else {
      expandedStockIds.add(stock.id);
    }
    render();
  });

  detailButton.addEventListener("click", () => {
    const nextId = activeDetailStockId === stock.id ? null : stock.id;
    activeDetailStockId = nextId;
    if (!nextId) {
      render();
      return;
    }

    loadDetailHistory(stock, activeDetailPeriod).then(() => {
      render();
    });
  });

  valuationForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const nextShares = toPriceNumber(sharesInput.value);
    const nextFairPrice = toPriceNumber(fairInput.value);
    const nextTargetPrice = toPriceNumber(targetInput.value);
    const nextBuyPlanShares = toPriceNumber(buyPlanInput.value);
    const nextSellPlanShares = toPriceNumber(sellPlanInput.value);
    let hasChange = false;

    stocks = stocks.map((item) => {
      if (item.id !== stock.id) {
        return item;
      }

      const updatedStock = { ...item };

      const currentShares = getBrokerShares(item);
      if (nextShares !== null && nextShares !== currentShares) {
        if (activeBrokerId === ALL_BROKERS_ID) {
          valuationStatus.hidden = false;
          valuationStatus.textContent = "보유수량 변경은 특정 증권사를 선택한 상태에서만 가능합니다.";
          showToast("보유수량 변경은 특정 증권사 선택 후 가능합니다.");
          return item;
        }
        Object.assign(updatedStock, setBrokerShares(item, activeBrokerId, nextShares));
        hasChange = true;
      }

      if (nextFairPrice !== null && nextFairPrice !== item.previousFairPrice) {
        updatedStock.previousFairPrice = nextFairPrice;
        updatedStock.fairPrice = null;
        updatedStock.fairPriceHistory = appendHistory(item.fairPriceHistory || [], nextFairPrice);
        hasChange = true;
      }

      if (nextTargetPrice !== null && nextTargetPrice !== item.previousTargetPrice) {
        updatedStock.previousTargetPrice = nextTargetPrice;
        updatedStock.targetPrice = null;
        updatedStock.targetPriceHistory = appendHistory(
          item.targetPriceHistory || [],
          nextTargetPrice
        );
        hasChange = true;
      }

      if (nextBuyPlanShares !== null && nextBuyPlanShares !== item.previousBuyPlanShares) {
        updatedStock.previousBuyPlanShares = nextBuyPlanShares;
        updatedStock.buyPlanShares = null;
        hasChange = true;
      }

      if (nextSellPlanShares !== null && nextSellPlanShares !== item.previousSellPlanShares) {
        updatedStock.previousSellPlanShares = nextSellPlanShares;
        updatedStock.sellPlanShares = null;
        hasChange = true;
      }

      return updatedStock;
    });

    if (!hasChange) {
      lastSavedValuationStockId = null;
      valuationStatus.hidden = false;
      valuationStatus.textContent = "변경된 값이 없습니다.";
      showToast("변경된 값이 없습니다.");
      return;
    }

    persistStocks();
    lastSavedValuationStockId = stock.id;
    lastValuationStatusMessage = "저장됨";
    showToast(`${stock.name} 저장 완료`);
    render();
  });

  applyPlanButton.addEventListener("click", () => {
    const currentStock = stocks.find((item) => item.id === stock.id);
    if (!currentStock) {
      return;
    }

    if (activeBrokerId === ALL_BROKERS_ID) {
      lastSavedValuationStockId = null;
      valuationStatus.hidden = false;
      valuationStatus.textContent = "예정 주수 적용은 특정 증권사를 선택한 상태에서만 가능합니다.";
      showToast("예정 주수 적용은 특정 증권사 선택 후 가능합니다.");
      return;
    }

    const buyPlanShares = currentStock.previousBuyPlanShares || 0;
    const sellPlanShares = currentStock.previousSellPlanShares || 0;

    if (buyPlanShares === 0 && sellPlanShares === 0) {
      lastSavedValuationStockId = null;
      valuationStatus.hidden = false;
      valuationStatus.textContent = "적용할 매수/매도 예정 주수가 없습니다.";
      showToast("적용할 매수/매도 예정 주수가 없습니다.");
      return;
    }

    const currentShares = getBrokerShares(currentStock);
    const nextShares = currentShares + buyPlanShares - sellPlanShares;
    if (nextShares < 0) {
      lastSavedValuationStockId = null;
      valuationStatus.hidden = false;
      valuationStatus.textContent = "매도 예정 주수가 현재 보유수량보다 큽니다.";
      showToast("매도 예정 주수가 현재 보유수량보다 큽니다.");
      return;
    }

    stocks = stocks.map((item) => {
      if (item.id !== stock.id) {
        return item;
      }

      return {
        ...item,
        ...setBrokerShares(item, activeBrokerId, nextShares),
        buyPlanShares: null,
        previousBuyPlanShares: null,
        sellPlanShares: null,
        previousSellPlanShares: null,
      };
    });

    persistStocks();
    lastSavedValuationStockId = stock.id;
    lastValuationStatusMessage = "적용됨";
    showToast(`${stock.name} 예정 주수 적용 완료`);
    render();
  });

  deleteButton.addEventListener("click", () => {
    stocks = stocks.filter((item) => item.id !== stock.id);
    expandedStockIds.delete(stock.id);
    if (activeDetailStockId === stock.id) {
      activeDetailStockId = null;
    }
    persistStocks();
    showToast(`${stock.name} 삭제 완료`);
    render();
  });

  return card;
}

function renderList() {
  const normalizedSavedSearchQuery = normalizeSearchTerm(activeSavedSearchQuery);
  const filteredStocks = stocks.filter(
    (stock) =>
      matchesStockFilter(stock, activeStockFilter) &&
      matchesSavedSearch(stock, normalizedSavedSearchQuery)
  );
  stockList.innerHTML = "";
  emptyState.hidden = filteredStocks.length > 0;

  if (!filteredStocks.length) {
    if (!stocks.length) {
      emptyState.textContent = "아직 저장된 종목이 없습니다. 왼쪽 폼에서 첫 종목을 추가해보세요.";
    } else if (normalizedSavedSearchQuery) {
      emptyState.textContent = "검색 조건에 맞는 저장 종목이 없습니다.";
    } else if (activeStockFilter === "domestic") {
      emptyState.textContent = "저장된 국내 종목이 없습니다.";
    } else if (activeStockFilter === "foreign") {
      emptyState.textContent = "저장된 국외 종목이 없습니다.";
    } else {
      emptyState.textContent = "표시할 종목이 없습니다.";
    }
  }

  filteredStocks.forEach((stock) => {
    stockList.append(createStockCard(stock));
  });
}

function renderValuationOverview() {
  const items = stocks
    .map((stock) => {
      const hasFairPrice = typeof stock.previousFairPrice === "number";
      const hasTargetPrice = typeof stock.previousTargetPrice === "number";
      if (!hasFairPrice && !hasTargetPrice) {
        return null;
      }

      const metrics = calculateMetrics(stock);
      const fairDifference = hasFairPrice ? stock.previousFairPrice - metrics.currentPrice : null;
      const fairDifferenceRate =
        hasFairPrice && metrics.currentPrice !== 0
          ? (fairDifference / metrics.currentPrice) * 100
          : null;
      const targetDifference = hasTargetPrice ? stock.previousTargetPrice - metrics.currentPrice : null;
      const targetDifferenceRate =
        hasTargetPrice && metrics.currentPrice !== 0
          ? (targetDifference / metrics.currentPrice) * 100
          : null;

      return {
        stock,
        currency: metrics.currency,
        currentPrice: metrics.currentPrice,
        fairPrice: hasFairPrice ? stock.previousFairPrice : null,
        fairDifference,
        fairDifferenceRate,
        targetPrice: hasTargetPrice ? stock.previousTargetPrice : null,
        targetDifference,
        targetDifferenceRate,
      };
    })
    .filter(Boolean);

  items.sort((left, right) => {
    if (activeValuationSort === "difference_asc") {
      return (left.fairDifference ?? left.targetDifference ?? 0) - (right.fairDifference ?? right.targetDifference ?? 0);
    }

    return (right.fairDifference ?? right.targetDifference ?? 0) - (left.fairDifference ?? left.targetDifference ?? 0);
  });

  valuationOverviewFields.count.textContent = `${items.length}개`;
  valuationOverviewFields.aboveCount.textContent = `${
    items.filter((item) => typeof item.fairDifference === "number" && item.fairDifference > 0).length
  }개`;
  valuationOverviewFields.belowCount.textContent = `${
    items.filter((item) => typeof item.fairDifference === "number" && item.fairDifference < 0).length
  }개`;

  valuationOverviewFields.list.innerHTML = "";
  valuationOverviewFields.grid.innerHTML = "";
  valuationOverviewFields.empty.hidden = items.length > 0;
  valuationOverviewFields.list.hidden = activeValuationView !== "cards" || !items.length;
  valuationOverviewFields.grid.hidden = activeValuationView !== "grid" || !items.length;

  if (!items.length) {
    return;
  }

  if (activeValuationView === "cards") {
    items.forEach((item) => {
      const article = document.createElement("article");
      article.className = "valuation-overview-card";

      const fairDifferenceClass =
        item.fairDifference > 0 ? "is-profit" : item.fairDifference < 0 ? "is-loss" : "";
      const targetDifferenceClass =
        item.targetDifference > 0 ? "is-profit" : item.targetDifference < 0 ? "is-loss" : "";

      article.innerHTML = `
        <div class="valuation-overview-top">
          <div>
            <h3>${item.stock.name}</h3>
            <p>${item.stock.symbol} · ${item.stock.market}</p>
          </div>
          <div class="valuation-current-badge">
            <span>현재주가</span>
            <strong>${formatCurrency(item.currentPrice, item.currency)}</strong>
          </div>
        </div>
        <div class="valuation-section">
          <div class="valuation-section-head">
            <span>적정주가 비교</span>
          </div>
          <div class="valuation-overview-grid">
            <div>
              <span>적정주가</span>
              <strong>${formatMaybeCurrency(item.fairPrice, item.currency)}</strong>
            </div>
            <div>
              <span>차이</span>
              <strong class="${fairDifferenceClass}">${formatDifference(item.fairDifference, item.currency)}</strong>
            </div>
            <div>
              <span>비율</span>
              <strong class="${fairDifferenceClass}">${formatPercent(item.fairDifferenceRate)}</strong>
            </div>
          </div>
        </div>
        <div class="valuation-section valuation-section-target">
          <div class="valuation-section-head">
            <span>목표주가 비교</span>
          </div>
          <div class="valuation-overview-grid valuation-overview-grid-target">
            <div>
              <span>목표주가</span>
              <strong>${formatMaybeCurrency(item.targetPrice, item.currency)}</strong>
            </div>
            <div>
              <span>차이</span>
              <strong class="${targetDifferenceClass}">${formatDifference(item.targetDifference, item.currency)}</strong>
            </div>
            <div>
              <span>비율</span>
              <strong class="${targetDifferenceClass}">${formatPercent(item.targetDifferenceRate)}</strong>
            </div>
          </div>
        </div>
      `;

      valuationOverviewFields.list.append(article);
    });
    return;
  }

  const table = document.createElement("div");
  table.className = "valuation-overview-table";
  table.innerHTML = `
    <div class="valuation-overview-row valuation-overview-row-head">
      <span>종목</span>
      <span>현재주가</span>
      <span>적정주가</span>
      <span>적정 차이</span>
      <span>적정 비율</span>
      <span>목표주가</span>
      <span>목표 차이</span>
      <span>목표 비율</span>
    </div>
  `;

  items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "valuation-overview-row";
    const fairDifferenceClass =
      item.fairDifference > 0 ? "is-profit" : item.fairDifference < 0 ? "is-loss" : "";
    const targetDifferenceClass =
      item.targetDifference > 0 ? "is-profit" : item.targetDifference < 0 ? "is-loss" : "";

    row.innerHTML = `
      <span class="valuation-overview-symbol-cell">
        <strong>${item.stock.name}</strong>
        <em>${item.stock.symbol} · ${item.stock.market}</em>
      </span>
      <span>${formatCurrency(item.currentPrice, item.currency)}</span>
      <span>${formatMaybeCurrency(item.fairPrice, item.currency)}</span>
      <span class="${fairDifferenceClass}">${formatDifference(item.fairDifference, item.currency)}</span>
      <span class="${fairDifferenceClass}">${formatPercent(item.fairDifferenceRate)}</span>
      <span>${formatMaybeCurrency(item.targetPrice, item.currency)}</span>
      <span class="${targetDifferenceClass}">${formatDifference(item.targetDifference, item.currency)}</span>
      <span class="${targetDifferenceClass}">${formatPercent(item.targetDifferenceRate)}</span>
    `;
    table.append(row);
  });

  valuationOverviewFields.grid.append(table);
}

function renderMyStocks() {
  myStocksFields.rail.innerHTML = "";
  myStocksFields.grid.innerHTML = "";
  myStocksFields.rail.style.setProperty("--my-stocks-columns", String(activeMyStocksColumns));

  const portfolioTotalKrw = stocks.reduce((total, stock) => {
    const metrics = calculateMetrics(stock);
    const holdingValueKrw = getHoldingValueInKrw(metrics);
    return typeof holdingValueKrw === "number" ? total + holdingValueKrw : total;
  }, 0);

  const items = stocks
    .map((stock) => {
      const metrics = calculateMetrics(stock);
      return {
        stock,
        metrics,
        holdingValueKrw: getHoldingValueInKrw(metrics),
      };
    })
    .filter((item) => matchesStockFilter(item.stock, activeMyStocksFilter));

  items.sort((left, right) => {
    const leftSortValue =
      typeof left.holdingValueKrw === "number" ? left.holdingValueKrw : left.metrics.value;
    const rightSortValue =
      typeof right.holdingValueKrw === "number" ? right.holdingValueKrw : right.metrics.value;

    if (activeMyStocksSort === "value_asc") {
      return leftSortValue - rightSortValue;
    }

    return rightSortValue - leftSortValue;
  });

  myStocksFields.empty.hidden = items.length > 0;
  myStocksFields.rail.hidden = activeMyStocksView !== "cards" || !items.length;
  myStocksFields.grid.hidden = activeMyStocksView !== "grid" || !items.length;

  if (!items.length) {
    if (!stocks.length) {
      myStocksFields.empty.textContent = "아직 저장된 종목이 없습니다. 종목 입력 탭에서 먼저 추가해보세요.";
    } else if (activeMyStocksFilter === "domestic") {
      myStocksFields.empty.textContent = "국내 종목이 없습니다.";
    } else if (activeMyStocksFilter === "foreign") {
      myStocksFields.empty.textContent = "국외 종목이 없습니다.";
    } else {
      myStocksFields.empty.textContent = "표시할 종목이 없습니다.";
    }
    return;
  }

  if (activeMyStocksView === "cards") {
    items.forEach(({ stock, metrics, holdingValueKrw }) => {
      const valueKrw = metrics.currency === "USD" ? holdingValueKrw : null;
      const currentPriceClass = getMyStockCurrentPriceClass(stock, metrics.currentPrice);
      const portfolioWeight =
        typeof holdingValueKrw === "number" && portfolioTotalKrw > 0
          ? (holdingValueKrw / portfolioTotalKrw) * 100
          : null;

      const article = document.createElement("article");
      article.className = "my-stock-card";
      article.innerHTML = `
        <div class="my-stock-card-top">
          <div>
            <h3>${stock.name}</h3>
            <p>${stock.symbol} · ${stock.market}</p>
          </div>
          <div class="my-stock-top-meta">
            <span class="my-stock-weight">${formatPercent(portfolioWeight)}</span>
            <span class="my-stock-market">${metrics.currency}</span>
          </div>
        </div>
        <div class="my-stock-card-grid">
          <div>
            <span>보유수량</span>
            <strong>${formatNumber(metrics.shares)}주</strong>
          </div>
          <div>
            <span>현재가</span>
            <strong class="${currentPriceClass}">${formatCurrency(metrics.currentPrice, metrics.currency)}</strong>
          </div>
          <div>
            <span>적정주가</span>
            <strong>${formatMaybeCurrency(stock.previousFairPrice, metrics.currency)}</strong>
          </div>
          <div>
            <span>목표주가</span>
            <strong>${formatMaybeCurrency(stock.previousTargetPrice, metrics.currency)}</strong>
          </div>
          <div>
            <span>평가금액</span>
            <strong>${formatCurrency(metrics.value, metrics.currency)}</strong>
          </div>
          ${
            valueKrw !== null
              ? `<div>
            <span>평가금액(원화)</span>
            <strong>${formatCurrency(valueKrw, "KRW")}</strong>
          </div>`
              : ""
          }
        </div>
      `;
      myStocksFields.rail.append(article);
    });
    return;
  }

  const table = document.createElement("div");
  table.className = "my-stocks-table";
  table.innerHTML = `
    <div class="my-stocks-row my-stocks-row-head">
      <span>종목</span>
      <span>비중</span>
      <span>통화</span>
      <span>보유수량</span>
      <span>현재가</span>
      <span>적정주가</span>
      <span>목표주가</span>
      <span>평가금액</span>
      <span>평가금액(원화)</span>
    </div>
  `;

  items.forEach(({ stock, metrics, holdingValueKrw }) => {
    const valueKrw = metrics.currency === "USD" ? holdingValueKrw : holdingValueKrw;
    const currentPriceClass = getMyStockCurrentPriceClass(stock, metrics.currentPrice);
    const portfolioWeight =
      typeof valueKrw === "number" && portfolioTotalKrw > 0
        ? (valueKrw / portfolioTotalKrw) * 100
        : null;
    const row = document.createElement("div");
    row.className = "my-stocks-row";
    row.innerHTML = `
      <span class="my-stocks-symbol-cell">
        <strong>${stock.name}</strong>
        <em>${stock.symbol} · ${stock.market}</em>
      </span>
      <span>${formatPercent(portfolioWeight)}</span>
      <span>${metrics.currency}</span>
      <span>${formatNumber(metrics.shares)}주</span>
      <span class="${currentPriceClass}">${formatCurrency(metrics.currentPrice, metrics.currency)}</span>
      <span>${formatMaybeCurrency(stock.previousFairPrice, metrics.currency)}</span>
      <span>${formatMaybeCurrency(stock.previousTargetPrice, metrics.currency)}</span>
      <span>${formatCurrency(metrics.value, metrics.currency)}</span>
      <span>${valueKrw !== null ? formatCurrency(valueKrw, "KRW") : "-"}</span>
    `;
    table.append(row);
  });

  myStocksFields.grid.append(table);
}

function render() {
  hubTabs.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.tab === activeHubTab);
  });
  valuationSortButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.sort === activeValuationSort);
  });
  valuationViewTabs.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.view === activeValuationView);
  });
  myStocksViewTabs.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.view === activeMyStocksView);
  });
  myStocksLayoutTabs.forEach((button) => {
    button.classList.toggle("is-active", Number(button.dataset.cols) === activeMyStocksColumns);
  });
  myStocksFilterTabs.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.filter === activeMyStocksFilter);
  });
  myStocksSortTabs.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.sort === activeMyStocksSort);
  });
  portfolioTab.hidden = activeHubTab !== "portfolio";
  myStocksTab.hidden = activeHubTab !== "my-stocks";
  valuationTab.hidden = activeHubTab !== "valuation";
  stockFilters.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.filter === activeStockFilter);
  });
  renderBrokerControls();
  renderSummary();
  renderList();
  renderMyStocks();
  renderValuationOverview();
}

function clearSearchResults() {
  searchResults.hidden = true;
  searchResults.innerHTML = "";
}

function resetStockFormSelection() {
  stockForm.reset();
  if (stockSharesField) {
    stockSharesField.value = "0";
  }
  selectedCatalogStock = null;
  selectedStock.hidden = true;
  stockCurrencyField.value = "";
  currentPricePreviewField.value = "";
  priceHelp.textContent = "선택한 종목의 최신 시세를 불러오고, 실패하면 모의 현재가를 보여줍니다.";
  clearSearchResults();
}

function resolveDuplicateDialog(action) {
  if (!duplicateDialogResolver) {
    return;
  }

  duplicateDialog.close();
  duplicateDialogResolver(action);
  duplicateDialogResolver = null;
}

async function openDuplicateDialog(stock, existingStock) {
  if (
    !duplicateDialog ||
    typeof duplicateDialog.showModal !== "function" ||
    !duplicateDialogMessage
  ) {
    const fallback = window.confirm(
      `${existingStock.name}이(가) 이미 저장되어 있습니다.\n확인: 합치기\n취소: 기존 값 수정`
    );
    return fallback ? "merge" : "replace";
  }

  duplicateDialogMessage.textContent = `${existingStock.name} (${existingStock.symbol}) 이(가) 이미 저장되어 있습니다. 보유수량 ${formatNumber(
    stock.shares
  )}주를 합칠지, 기존 보유수량을 새 값으로 바꿀지 선택해주세요.`;

  return new Promise((resolve) => {
    duplicateDialogResolver = resolve;
    duplicateDialog.showModal();
  });
}

function applySelectedStock(stock) {
  selectedCatalogStock = stock;
  stockNameField.value = stock.name;
  stockSymbolField.value = stock.symbol;
  stockMarketField.value = stock.market;
  stockCurrencyField.value = stock.currency;
  stockSearch.value = getStockLabel(stock);
  selectedStockValue.textContent = `${getStockLabel(stock)} · ${stock.market}`;
  currentPricePreviewField.value = formatCurrency(getCurrentPrice(stock), stock.currency);
  const latestQuote = getLatestQuote(stock);
  priceHelp.textContent = latestQuote?.asOf
    ? `${latestQuote.source} 기준 ${latestQuote.asOf} 시세를 표시합니다.`
    : "실제 시세를 불러오는 중이며, 실패하면 모의 현재가로 표시됩니다.";
  selectedStock.hidden = false;
  clearSearchResults();
}

function renderSearchResults(items) {
  searchResults.innerHTML = "";
  searchResults.hidden = false;

  if (!items.length) {
    const empty = document.createElement("div");
    empty.className = "search-empty";
    empty.textContent = "검색 결과가 없습니다.";
    searchResults.append(empty);
    return;
  }

  items.forEach((stock) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "search-result";
    button.innerHTML = `<strong>${getStockLabel(stock)}</strong><span>${stock.market}</span>`;
    const preventMouseFocusShift = (event) => {
      if ("pointerType" in event && event.pointerType && event.pointerType !== "mouse") {
        return;
      }
      event.preventDefault();
    };
    const selectResult = () => {
      applySelectedStock(stock);
    };

    button.addEventListener("mousedown", preventMouseFocusShift);
    button.addEventListener("pointerdown", preventMouseFocusShift);
    button.addEventListener("click", selectResult);
    searchResults.append(button);
  });
}

function searchStocks(query) {
  if (!isCatalogLoaded) {
    renderSearchResults([]);
    return;
  }

  const normalizedQuery = normalizeSearchTerm(query);
  if (!normalizedQuery) {
    clearSearchResults();
    return;
  }

  const getMatchScore = (stock) => {
    const symbol = normalizeSearchTerm(stock.symbol);
    const name = normalizeSearchTerm(stock.name);
    const label = normalizeSearchTerm(getStockLabel(stock));
    const aliases = (stock.aliases || []).map(normalizeSearchTerm);

    if (symbol === normalizedQuery) {
      return 0;
    }

    if (aliases.some((alias) => alias === normalizedQuery)) {
      return 1;
    }

    if (name === normalizedQuery || label === normalizedQuery) {
      return 2;
    }

    if (symbol.startsWith(normalizedQuery)) {
      return 3;
    }

    if (aliases.some((alias) => alias.startsWith(normalizedQuery))) {
      return 4;
    }

    if (name.startsWith(normalizedQuery) || label.startsWith(normalizedQuery)) {
      return 5;
    }

    if (
      symbol.includes(normalizedQuery) ||
      name.includes(normalizedQuery) ||
      label.includes(normalizedQuery) ||
      aliases.some((alias) => alias.includes(normalizedQuery))
    ) {
      return 6;
    }

    return Infinity;
  };

  const results = stockCatalog
    .map((stock) => ({
      stock,
      score: getMatchScore(stock),
    }))
    .filter((item) => Number.isFinite(item.score))
    .sort((left, right) => {
      if (left.score !== right.score) {
        return left.score - right.score;
      }

      return left.stock.symbol.localeCompare(right.stock.symbol);
    })
    .map((item) => item.stock)
    .slice(0, 8);

  renderSearchResults(results);
}

stockSearch.addEventListener("input", () => {
  const query = stockSearch.value.trim();
  const selectedLabel = selectedCatalogStock ? getStockLabel(selectedCatalogStock) : "";

  if (!query) {
    selectedCatalogStock = null;
    stockNameField.value = "";
    stockSymbolField.value = "";
    stockMarketField.value = "";
    stockCurrencyField.value = "";
    currentPricePreviewField.value = "";
    priceHelp.textContent = "선택한 종목의 최신 시세를 불러오고, 실패하면 모의 현재가를 보여줍니다.";
    selectedStock.hidden = true;
    clearSearchResults();
    return;
  }

  if (query !== selectedLabel) {
    selectedCatalogStock = null;
    stockNameField.value = "";
    stockSymbolField.value = "";
    stockMarketField.value = "";
    stockCurrencyField.value = "";
    currentPricePreviewField.value = "";
    selectedStock.hidden = true;
  }

  searchStocks(query);
});

stockSearch.addEventListener("focus", () => {
  if (stockSearch.value.trim()) {
    searchStocks(stockSearch.value);
  }
});

async function loadStockCatalog() {
  try {
    const [catalogResponse, aliasResponse] = await Promise.all([
      fetch("./data/stocks.json"),
      fetch("./data/us-aliases.json"),
    ]);
    if (!catalogResponse.ok) {
      throw new Error(`HTTP ${catalogResponse.status}`);
    }

    stockCatalog = await catalogResponse.json();
    aliasDictionary = aliasResponse.ok ? await aliasResponse.json() : {};
    stockCatalog = stockCatalog.map((stock) => ({
      ...stock,
      currency: getCurrencyForMarket(stock.market),
      aliases: aliasDictionary[stock.symbol] || [],
    }));
    isCatalogLoaded = true;
    setSearchHelp(
      `한국/미국 종목 ${stockCatalog.length.toLocaleString("ko-KR")}개를 불러왔습니다. 종목코드 또는 종목명을 검색해보세요.`
    );
  } catch (error) {
    console.error(error);
    isCatalogLoaded = false;
    setSearchHelp("종목 목록을 불러오지 못했습니다. 로컬 서버를 다시 실행해보세요.");
  }
}

stockForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const formData = new FormData(stockForm);

    if (activeBrokerId === ALL_BROKERS_ID) {
      window.alert("종목 저장은 전체가 아닌 특정 증권사를 선택한 상태에서만 가능합니다.");
      return;
    }

    if (!storageReady) {
      window.alert("저장소를 준비하는 중입니다. 잠시 후 다시 시도해주세요.");
      return;
    }

    if (!isCatalogLoaded) {
      window.alert("종목 목록을 아직 불러오지 못했습니다. 잠시 후 다시 시도해주세요.");
      return;
    }

    if (!selectedCatalogStock) {
      window.alert("종목을 검색한 뒤 목록에서 선택해주세요.");
      stockSearch.focus();
      return;
    }

    const stock = {
      id: createStockId(),
      name: formData.get("name").toString().trim(),
      symbol: formData.get("symbol").toString().trim().toUpperCase(),
      shares: parseSharesValue(formData.get("shares")),
      sharesByBroker: {
        [activeBrokerId]: parseSharesValue(formData.get("shares")) ?? 0,
      },
      market: formData.get("market").toString().trim(),
      currency: formData.get("currency").toString().trim(),
      fairPrice: null,
      previousFairPrice: null,
      targetPrice: null,
      previousTargetPrice: null,
      buyPlanShares: null,
      previousBuyPlanShares: null,
      sellPlanShares: null,
      previousSellPlanShares: null,
      priceHistory: [createHistoryPoint(getCurrentPrice(selectedCatalogStock))],
      fairPriceHistory: [],
      targetPriceHistory: [],
    };

    if (stock.shares === null) {
      window.alert("보유 수량은 0 이상으로 입력해주세요.");
      stockSharesField?.focus();
      return;
    }

    const existingStock = stocks.find((item) => isSameStock(item, stock));
    if (existingStock) {
      let handled = false;
      const currentBrokerShares = getBrokerShares(existingStock);

      if (currentBrokerShares > 0) {
        const action = await openDuplicateDialog(stock, existingStock);
        if (action === "cancel") {
          return;
        }

        stocks = stocks.map((item) => {
          if (!isSameStock(item, stock)) {
            return item;
          }

          if (handled) {
            return item;
          }

          handled = true;
          const nextShares = action === "merge" ? getBrokerShares(item) + stock.shares : stock.shares;

          return {
            ...item,
            name: stock.name,
            symbol: stock.symbol,
            market: stock.market,
            currency: stock.currency,
            ...setBrokerShares(item, activeBrokerId, nextShares),
          };
        });
      } else {
        stocks = stocks.map((item) => {
          if (!isSameStock(item, stock)) {
            return item;
          }

          if (handled) {
            return item;
          }

          handled = true;

          return {
            ...item,
            name: stock.name,
            symbol: stock.symbol,
            market: stock.market,
            currency: stock.currency,
            ...setBrokerShares(item, activeBrokerId, stock.shares),
          };
        });
      }
    } else {
      stocks = [stock, ...stocks];
    }

    persistStocks();
    resetStockFormSelection();
    showToast(`${stock.name} 저장 완료`);
    render();
    refreshQuotes();
  } catch (error) {
    console.error(error);
    window.alert("종목 저장 중 오류가 발생했습니다. 다시 시도해주세요.");
  }
});

resetButton.addEventListener("click", () => {
  if (!stocks.length) {
    return;
  }

  const confirmed = window.confirm("저장된 모든 종목을 삭제할까요?");
  if (!confirmed) {
    return;
  }

  stocks = [];
  activeDetailStockId = null;
  persistStocks();
  showToast("저장된 모든 종목을 삭제했습니다.");
  render();
});

expandAllButton?.addEventListener("click", () => {
  stocks.forEach((stock) => {
    expandedStockIds.add(stock.id);
  });
  showToast("모든 종목을 펼쳤습니다.");
  render();
});

collapseAllButton?.addEventListener("click", () => {
  expandedStockIds.clear();
  activeDetailStockId = null;
  showToast("모든 종목을 접었습니다.");
  render();
});

stockFilters.forEach((button) => {
  button.addEventListener("click", () => {
    activeStockFilter = button.dataset.filter || "all";
    persistPreferences();
    showToast(
      activeStockFilter === "domestic"
        ? "국내 종목만 표시합니다."
        : activeStockFilter === "foreign"
          ? "국외 종목만 표시합니다."
          : "전체 종목을 표시합니다."
    );
    render();
  });
});

brokerEditButton?.addEventListener("click", () => {
  setBrokerEditingState(true);
});

brokerAddButton?.addEventListener("click", () => {
  addBrokerDraft();
});

brokerSaveButton?.addEventListener("click", () => {
  saveBrokerDrafts();
});

brokerCancelButton?.addEventListener("click", () => {
  setBrokerEditingState(false);
});

exportBackupButton?.addEventListener("click", () => {
  downloadJsonBackup();
});

importBackupButton?.addEventListener("click", () => {
  importBackupInput?.click();
});

importBackupInput?.addEventListener("change", () => {
  importJsonBackup(importBackupInput.files?.[0]);
});

hubTabs.forEach((button) => {
  button.addEventListener("click", () => {
    activeHubTab = button.dataset.tab || "portfolio";
    ensureBrokerSelectionForTab(activeHubTab);
    persistPreferences();
    showToast(
      activeHubTab === "valuation"
        ? "적정주가 비교 탭으로 이동했습니다."
        : activeHubTab === "my-stocks"
          ? "내 종목 탭으로 이동했습니다."
          : "종목 입력 탭으로 이동했습니다."
    );
    render();
  });
});

valuationSortButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeValuationSort = button.dataset.sort || "difference_desc";
    persistPreferences();
    render();
  });
});

valuationViewTabs.forEach((button) => {
  button.addEventListener("click", () => {
    activeValuationView = button.dataset.view || "cards";
    persistPreferences();
    render();
  });
});

valuationRefreshButton?.addEventListener("click", () => {
  refreshQuotesManually();
});

myStocksViewTabs.forEach((button) => {
  button.addEventListener("click", () => {
    activeMyStocksView = button.dataset.view || "cards";
    persistPreferences();
    render();
  });
});

myStocksLayoutTabs.forEach((button) => {
  button.addEventListener("click", () => {
    activeMyStocksColumns = Number(button.dataset.cols) || 3;
    persistPreferences();
    render();
  });
});

myStocksFilterTabs.forEach((button) => {
  button.addEventListener("click", () => {
    activeMyStocksFilter = button.dataset.filter || "all";
    persistPreferences();
    render();
  });
});

myStocksSortTabs.forEach((button) => {
  button.addEventListener("click", () => {
    activeMyStocksSort = button.dataset.sort || "value_desc";
    persistPreferences();
    render();
  });
});

savedStockSearch?.addEventListener("input", () => {
  activeSavedSearchQuery = savedStockSearch.value.trim();
  render();
});

document.addEventListener("focusout", () => {
  window.setTimeout(() => {
    if (pendingRenderAfterInput && !isUserEditingInput()) {
      pendingRenderAfterInput = false;
      render();
    }
  }, 0);
});

function refreshSelectedPricePreview() {
  if (!selectedCatalogStock) {
    return;
  }

  currentPricePreviewField.value = formatCurrency(
    getCurrentPrice(selectedCatalogStock),
    selectedCatalogStock.currency
  );

  const latestQuote = getLatestQuote(selectedCatalogStock);
  priceHelp.textContent = latestQuote?.asOf
    ? `${latestQuote.source} 기준 ${latestQuote.asOf} 시세를 표시합니다.`
    : "실제 시세를 불러오는 중이며, 실패하면 모의 현재가로 표시됩니다.";
}

async function fetchQuotes(items) {
  const response = await fetch("/api/quotes", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ items }),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const payload = await response.json();
  return payload.quotes || {};
}

async function refreshFxRate() {
  try {
    const response = await fetch("/api/fx");
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const payload = await response.json();
    currentFxRate = typeof payload.rate === "number" ? payload.rate : null;
    currentFxMeta = payload;
    renderSummary();
  } catch (error) {
    console.error(error);
  }
}

async function fetchDetailHistory(stock, period) {
  const response = await fetch("/api/history", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      symbol: stock.symbol,
      market: stock.market,
      period,
    }),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const payload = await response.json();
  return Array.isArray(payload.points) ? payload.points : [];
}

async function loadDetailHistory(stock, period) {
  try {
    const points = await fetchDetailHistory(stock, period);
    const historyKey = `${stock.id}:${period}`;
    detailHistoryStore.set(historyKey, points);
  } catch (error) {
    console.error(error);
  }
}

async function refreshQuotes() {
  const quoteTargets = [];

  if (selectedCatalogStock) {
    quoteTargets.push({
      symbol: selectedCatalogStock.symbol,
      market: selectedCatalogStock.market,
    });
  }

  stocks.forEach((stock) => {
    quoteTargets.push({
      symbol: stock.symbol,
      market: stock.market,
    });
  });

  const dedupedTargets = Array.from(
    new Map(
      quoteTargets.map((item) => [`${item.market}:${item.symbol}`, item])
    ).values()
  );

  if (!dedupedTargets.length) {
    return;
  }

  try {
    const quotes = await fetchQuotes(dedupedTargets);
    Object.entries(quotes).forEach(([key, quote]) => {
      if (quote && !quote.error && typeof quote.price === "number") {
        liveQuoteStore.set(key, quote);
      }
    });
    stocks = stocks.map((stock) => ({
      ...stock,
      priceHistory: appendHistory(stock.priceHistory || [], getCurrentPrice(stock)),
    }));
    persistStocks();
    refreshSelectedPricePreview();
    requestRenderAfterInput();
  } catch (error) {
    console.error(error);
    stocks = stocks.map((stock) => ({
      ...stock,
      priceHistory: appendHistory(stock.priceHistory || [], getCurrentPrice(stock)),
    }));
    persistStocks();
    refreshSelectedPricePreview();
    requestRenderAfterInput();
  }
}

async function refreshQuotesManually() {
  if (!valuationRefreshButton) {
    await refreshQuotes();
    return;
  }

  valuationRefreshButton.disabled = true;
  valuationRefreshButton.textContent = "새로고침 중";

  try {
    await refreshQuotes();
    showToast("현재가를 새로고침했습니다.");
  } finally {
    valuationRefreshButton.disabled = false;
    valuationRefreshButton.textContent = "현재가 새로고침";
  }
}

function startPriceTicker() {
  if (priceTickerId) {
    window.clearInterval(priceTickerId);
  }

  priceTickerId = window.setInterval(refreshQuotes, 60 * 1000);
}

duplicateMergeButton?.addEventListener("click", () => {
  resolveDuplicateDialog("merge");
});

duplicateReplaceButton?.addEventListener("click", () => {
  resolveDuplicateDialog("replace");
});

duplicateCancelButton?.addEventListener("click", () => {
  resolveDuplicateDialog("cancel");
});

duplicateDialog?.addEventListener("cancel", (event) => {
  event.preventDefault();
  resolveDuplicateDialog("cancel");
});

async function initializeApp() {
  stocks = await loadStocks();
  applyPreferences(await loadPreferences());
  storageReady = true;
  render();
  await loadStockCatalog();
  refreshFxRate();
  refreshQuotes();
  startPriceTicker();
}

initializeApp().catch((error) => {
  console.error(error);
  storageReady = true;
  render();
  loadStockCatalog();
  refreshFxRate();
  startPriceTicker();
});

registerServiceWorker();
