
export default async (request) => {
  const url = new URL(request.url);
  const symbol = url.searchParams.get("symbol") || "EUR/USD";
  const interval = url.searchParams.get("interval") || "1min";

  const allowedSymbols = new Set([
    const allowedSymbols = new Set([
  "EUR/USD", "GBP/USD", "USD/JPY", "AUD/USD", "USD/CAD",
  "BTC/USD", "ETH/USD", "XRP/USD", "SOL/USD"
]);

  const allowedIntervals = new Set([
    "1min", "5min", "15min"
  ]);

  if (!allowedSymbols.has(symbol) ||
      !allowedIntervals.has(interval)) {
    return Response.json(
      { error: "Par ou período inválido." },
      { status: 400 }
    );
  }

  const apiKey = process.env.TWELVEDATA_API_KEY;

  if (!apiKey) {
    return Response.json(
      { error: "API Key não configurada no Netlify." },
      { status: 503 }
    );
  }

  const endpoint = new URL(
    "https://api.twelvedata.com/time_series"
  );

  endpoint.searchParams.set("symbol", symbol);
  endpoint.searchParams.set("interval", interval);
  endpoint.searchParams.set("outputsize", "100");
  endpoint.searchParams.set("apikey", apiKey);

  try {
    const response = await fetch(endpoint);
    const data = await response.json();

    if (!response.ok || data.status === "error" ||
        !Array.isArray(data.values)) {
      return Response.json(
        { error: data.message || "Erro nos dados." },
        { status: 502 }
      );
    }

    return Response.json({
      source: "Twelve Data",
      symbol,
      interval,
      values: data.values
    });
  } catch {
    return Response.json(
      { error: "Falha na conexão." },
      { status: 502 }
    );
  }
};
