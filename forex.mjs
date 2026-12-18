export default async (request) => {
  const url = new URL(request.url);
  const symbol = url.searchParams.get("symbol") || "EUR/USD";
  const interval = url.searchParams.get("interval") || "1min";
  const allowedSymbols = new Set([
  "EUR/USD", "GBP/USD", "USD/JPY", "AUD/USD", "USD/CAD",
  "BTC/USD", "ETH/USD", "XRP/USD", "SOL/USD"
]);
  const allowedIntervals = new Set(["1min","5min","15min"]);
  if (!allowedSymbols.has(symbol) || !allowedIntervals.has(interval)) {
    return Response.json({ error: "Par ou período não permitido." }, { status: 400 });
  }
  const apiKey = process.env.TWELVEDATA_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "Chave TWELVEDATA_API_KEY ainda não configurada no Netlify." }, { status: 503 });
  }
  const endpoint = new URL("https://api.twelvedata.com/time_series");
  endpoint.searchParams.set("symbol", symbol);
  endpoint.searchParams.set("interval", interval);
  endpoint.searchParams.set("outputsize", "100");
  endpoint.searchParams.set("apikey", apiKey);
  try {
    const upstream = await fetch(endpoint, { headers: { "Accept": "application/json" } });
    const data = await upstream.json();
    if (!upstream.ok || data.status === "error" || !Array.isArray(data.values)) {
      return Response.json({ error: data.message || "Provedor não retornou candles. Verifique limite e plano da API." }, { status: 502 });
    }
    return Response.json(
      { source: "Twelve Data", symbol, interval, values: data.values },
      { headers: { "Cache-Control": "public, max-age=30" } }
    );
  } catch {
    return Response.json({ error: "Não foi possível conectar ao provedor de cotações." }, { status: 502 });
  }
};
