
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/foxbit") {
      const interval = url.searchParams.get("interval") || "1m";

      if (!["1m", "5m", "15m"].includes(interval)) {
        return Response.json({ error: "Intervalo inválido" }, { status: 400 });
      }

      try {
        const response = await fetch(
          `https://api.foxbit.com.br/rest/v3/markets/btcbrl/candlesticks?interval=${interval}`
        );

        if (!response.ok) {
          throw new Error("Foxbit respondeu: " + response.status);
        }

        const candles = await response.json();

        if (!Array.isArray(candles)) {
          throw new Error("Formato de dados inválido da Foxbit");
        }

        const values = candles.map(c => ({
          datetime: new Date(Number(c[0])).toISOString(),
          open: c[1],
          high: c[2],
          low: c[3],
          close: c[4]
        }));

        return Response.json({
          source: "Foxbit",
          symbol: "BTC/BRL",
          interval,
          values
        });
      } catch (error) {
        return Response.json({ error: error.message }, { status: 502 });
      }
    }

    if (url.pathname === "/api/forex") {
      const symbol = url.searchParams.get("symbol") || "EUR/USD";
      const interval = url.searchParams.get("interval") || "1min";

      const allowed = ["EUR/USD", "GBP/USD", "USD/JPY", "AUD/USD", "USD/CAD"];

      if (!allowed.includes(symbol)) {
        return Response.json({ error: "Par não permitido" }, { status: 400 });
      }

      if (!["1min", "5min", "15min"].includes(interval)) {
        return Response.json({ error: "Período inválido" }, { status: 400 });
      }

      if (!env.TWELVEDATA_API_KEY) {
        return Response.json(
          { error: "Segredo TWELVEDATA_API_KEY não configurado" },
          { status: 500 }
        );
      }

      try {
        const apiUrl = new URL("https://api.twelvedata.com/time_series");
        apiUrl.searchParams.set("symbol", symbol);
        apiUrl.searchParams.set("interval", interval);
        apiUrl.searchParams.set("outputsize", "100");
        apiUrl.searchParams.set("apikey", env.TWELVEDATA_API_KEY);

        const response = await fetch(apiUrl.toString());
        const data = await response.json();

        if (!response.ok || data.status === "error" || !Array.isArray(data.values)) {
          throw new Error(data.message || "Erro ao consultar Twelve Data");
        }

        const values = data.values.map(v => ({
          datetime: v.datetime,
          open: v.open,
          high: v.high,
          low: v.low,
          close: v.close
        }));

        return Response.json({
          source: "Twelve Data",
          symbol,
          interval,
          values
        });
      } catch (error) {
        return Response.json({ error: error.message }, { status: 502 });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
