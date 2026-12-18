
import { createHmac } from "node:crypto";

export const handler = async () => {
  const apiKey = process.env.BINANCE_API_KEY;
  const apiSecret = process.env.BINANCE_API_SECRET;

  if (!apiKey || !apiSecret) {
    return {
      statusCode: 503,
      body: JSON.stringify({
        error: "Credenciais Binance não configuradas."
      })
    };
  }

  const params = new URLSearchParams({
    recvWindow: "5000",
    timestamp: Date.now().toString()
  });

  const signature = createHmac("sha256", apiSecret)
    .update(params.toString())
    .digest("hex");

  params.set("signature", signature);

  try {
    const response = await fetch(
      `https://testnet.binance.vision/api/v3/account?${params}`,
      {
        headers: {
          "X-MBX-APIKEY": apiKey
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return {
        statusCode: response.status,
        body: JSON.stringify({
          error: data.msg || "Erro na Binance Testnet."
        })
      };
    }

    const balances = (data.balances || []).filter(
      item => Number(item.free) > 0 || Number(item.locked) > 0
    );

    return {
      statusCode: 200,
      body: JSON.stringify({
        connected: true,
        environment: "Binance Spot Testnet",
        balances
      })
    };
  } catch {
    return {
      statusCode: 502,
      body: JSON.stringify({
        error: "Falha ao conectar com a Binance Testnet."
      })
    };
  }
};
