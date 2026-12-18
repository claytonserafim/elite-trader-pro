export default {
  async fetch(request) {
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
          throw new Error("Erro na Foxbit: " + response.status);
        }

        const candles = await response.json();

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

    return new Response("ELITE TRADER PRO - API ativa");
  }
};
