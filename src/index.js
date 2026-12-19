
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/foxbit") {
      const symbol = (url.searchParams.get("symbol") || "BTC/BRL")
        .toUpperCase()
        .replace(/\s/g, "");

      const interval = url.searchParams.get("interval") || "1m";

      const allowedSymbols = [
        "BTC/BRL",
        "ETH/BRL",
        "BTC/USD",
        "ETH/USD",
        "SOL/USD",
        "XRP/USD"
      ];

      if (!allowedSymbols.includes(symbol)) {
        return Response.json(
          { error: "Par não permitido: " + symbol },
          { status: 400 }
        );
      }

      if (!["1m", "5m", "15m"].includes(interval)) {
        return Response.json(
          { error: "Intervalo inválido" },
          { status: 400 }
        );
      }

      try {
        // Consulta os mercados realmente disponíveis na Foxbit.
        const marketsResponse = await fetch(
          "https://api.foxbit.com.br/rest/v3/markets"
        );

        if (!marketsResponse.ok) {
          throw new Error(
            "Erro ao consultar mercados da Foxbit: " +
            marketsResponse.status
          );
        }

        const marketsResult = await marketsResponse.json();
        const markets = Array.isArray(marketsResult)
          ? marketsResult
          : marketsResult.data;

        if (!Array.isArray(markets)) {
          throw new Error("Lista de mercados inválida da Foxbit");
        }

        const requestedMarket = symbol.replace("/", "").toLowerCase();

        const market = markets.find(
          item =>
            String(item.symbol || "").toLowerCase() === requestedMarket
        );

        if (!market) {
          return Response.json(
            {
              error:
                "O par " + symbol +
                " não está disponível na Foxbit. Nenhuma cotação foi inventada.",
              symbol,
              source: "Foxbit"
            },
            { status: 404 }
          );
        }

        // Busca candles do mercado exato selecionado.
        const candlesUrl =
          "https://api.foxbit.com.br/rest/v3/markets/" +
          encodeURIComponent(market.symbol) +
          "/candlesticks?interval=" +
          encodeURIComponent(interval);

        const candlesResponse = await fetch(candlesUrl);

        if (!candlesResponse.ok) {
          throw new Error(
            "Erro ao buscar candles: " + candlesResponse.status
          );
        }

        const candlesResult = await candlesResponse.json();

        const candles = Array.isArray(candlesResult)
          ? candlesResult
          : candlesResult.data || candlesResult.values;

        if (!Array.isArray(candles) || candles.length === 0) {
          throw new Error("A Foxbit não retornou candles para " + symbol);
        }

        const values = candles.map(c => {
          if (!Array.isArray(c) || c.length < 5) {
            throw new Error("Formato de candle inválido");
          }

          const timestamp = Number(c[0]);

          if (!Number.isFinite(timestamp)) {
            throw new Error("Data de candle inválida");
          }

          return {
            datetime: new Date(timestamp).toISOString(),
            open: String(c[1]),
            high: String(c[2]),
            low: String(c[3]),
            close: String(c[4])
          };
        });

        return Response.json({
          source: "Foxbit",
          symbol,
          market_symbol: market.symbol,
          interval,
          count: values.length,
          values
        });

      } catch (error) {
        return Response.json(
          {
            error: error.message || "Erro desconhecido na Foxbit",
            source: "Foxbit",
            symbol
          },
          { status: 502 }
        );
      }
    }

    return env.ASSETS.fetch(request);
  }
};
