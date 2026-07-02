const http = require("http");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const PORT = 3000;
const ROOT = __dirname;
const QUOTE_CACHE_TTL_MS = 60 * 1000;
const quoteCache = new Map();
const historyCache = new Map();
let fxCache = null;

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function resolveFilePath(urlPath) {
  const requestedPath = urlPath === "/" ? "/index.html" : urlPath;
  const safePath = path.normalize(requestedPath).replace(/^(\.\.[/\\])+/, "");
  return path.join(ROOT, safePath);
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(payload));
}

function readRequestBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";

    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1024 * 1024) {
        reject(new Error("Request body is too large."));
      }
    });

    request.on("end", () => {
      resolve(body);
    });

    request.on("error", reject);
  });
}

function splitCachedQuotes(items) {
  const freshQuotes = {};
  const staleItems = [];
  const now = Date.now();

  items.forEach((item) => {
    const key = `${item.market}:${item.symbol}`;
    const cached = quoteCache.get(key);

    if (cached && now - cached.fetchedAt < QUOTE_CACHE_TTL_MS) {
      freshQuotes[key] = cached.data;
      return;
    }

    staleItems.push(item);
  });

  return { freshQuotes, staleItems };
}

function fetchQuotesFromPython(items) {
  return new Promise((resolve, reject) => {
    if (!items.length) {
      resolve({});
      return;
    }

    const child = spawn("python3", [path.join(ROOT, "scripts/get_quotes.py")], {
      cwd: ROOT,
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("error", reject);

    child.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(stderr || `Quote script exited with code ${code}`));
        return;
      }

      try {
        const parsed = JSON.parse(stdout || "{}");
        resolve(parsed.quotes || {});
      } catch (error) {
        reject(error);
      }
    });

    child.stdin.end(JSON.stringify({ items }));
  });
}

function fetchHistoryFromPython({ symbol, market, period }) {
  return new Promise((resolve, reject) => {
    const child = spawn("python3", [path.join(ROOT, "scripts/get_history.py")], {
      cwd: ROOT,
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("error", reject);

    child.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(stderr || `History script exited with code ${code}`));
        return;
      }

      try {
        resolve(JSON.parse(stdout || "{}"));
      } catch (error) {
        reject(error);
      }
    });

    child.stdin.end(JSON.stringify({ symbol, market, period }));
  });
}

function fetchFxFromPython() {
  return new Promise((resolve, reject) => {
    const child = spawn("python3", [path.join(ROOT, "scripts/get_fx.py")], {
      cwd: ROOT,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("error", reject);

    child.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(stderr || `FX script exited with code ${code}`));
        return;
      }

      try {
        resolve(JSON.parse(stdout || "{}"));
      } catch (error) {
        reject(error);
      }
    });
  });
}

async function handleQuoteApi(request, response) {
  try {
    const rawBody = await readRequestBody(request);
    const parsed = rawBody ? JSON.parse(rawBody) : {};
    const items = Array.isArray(parsed.items) ? parsed.items : [];
    const normalizedItems = items
      .map((item) => ({
        symbol: String(item.symbol || "").trim().toUpperCase(),
        market: String(item.market || "").trim().toUpperCase(),
      }))
      .filter((item) => item.symbol && item.market);

    const { freshQuotes, staleItems } = splitCachedQuotes(normalizedItems);
    const fetchedQuotes = await fetchQuotesFromPython(staleItems);

    Object.entries(fetchedQuotes).forEach(([key, data]) => {
      if (!data.error) {
        quoteCache.set(key, { data, fetchedAt: Date.now() });
      }
    });

    sendJson(response, 200, {
      quotes: {
        ...freshQuotes,
        ...fetchedQuotes,
      },
    });
  } catch (error) {
    sendJson(response, 500, {
      error: error instanceof Error ? error.message : "Unknown quote error",
    });
  }
}

async function handleHistoryApi(request, response) {
  try {
    const rawBody = await readRequestBody(request);
    const parsed = rawBody ? JSON.parse(rawBody) : {};
    const symbol = String(parsed.symbol || "").trim().toUpperCase();
    const market = String(parsed.market || "").trim().toUpperCase();
    const period = String(parsed.period || "month").trim().toLowerCase();
    const cacheKey = `${market}:${symbol}:${period}`;
    const cached = historyCache.get(cacheKey);
    const now = Date.now();

    if (cached && now - cached.fetchedAt < QUOTE_CACHE_TTL_MS) {
      sendJson(response, 200, cached.data);
      return;
    }

    const history = await fetchHistoryFromPython({ symbol, market, period });
    historyCache.set(cacheKey, { data: history, fetchedAt: now });
    sendJson(response, 200, history);
  } catch (error) {
    sendJson(response, 500, {
      error: error instanceof Error ? error.message : "Unknown history error",
    });
  }
}

async function handleFxApi(_request, response) {
  try {
    const now = Date.now();
    if (fxCache && now - fxCache.fetchedAt < QUOTE_CACHE_TTL_MS) {
      sendJson(response, 200, fxCache.data);
      return;
    }

    const fx = await fetchFxFromPython();
    fxCache = { data: fx, fetchedAt: now };
    sendJson(response, 200, fx);
  } catch (error) {
    sendJson(response, 500, {
      error: error instanceof Error ? error.message : "Unknown fx error",
    });
  }
}

const server = http.createServer((request, response) => {
  const requestUrl = new URL(request.url, `http://${request.headers.host}`);

  if (request.method === "POST" && requestUrl.pathname === "/api/quotes") {
    handleQuoteApi(request, response);
    return;
  }

  if (request.method === "POST" && requestUrl.pathname === "/api/history") {
    handleHistoryApi(request, response);
    return;
  }

  if (request.method === "GET" && requestUrl.pathname === "/api/fx") {
    handleFxApi(request, response);
    return;
  }

  const filePath = resolveFilePath(requestUrl.pathname);

  fs.readFile(filePath, (error, content) => {
    if (error) {
      if (error.code === "ENOENT") {
        response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        response.end("404 Not Found");
        return;
      }

      response.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("500 Internal Server Error");
      return;
    }

    const extension = path.extname(filePath).toLowerCase();
    const contentType = contentTypes[extension] || "application/octet-stream";

    response.writeHead(200, { "Content-Type": contentType });
    response.end(content);
  });
});

server.listen(PORT, () => {
  console.log(`Stock Diary server is running at http://localhost:${PORT}`);
});
