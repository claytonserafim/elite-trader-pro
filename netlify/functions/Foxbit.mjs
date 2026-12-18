
export const handler = async () => {
  try {
    const response = await fetch(
      "https://api.foxbit.com.br/rest/v3/markets/btcbrl/ticker/24hr"
    );

    if (!response.ok) {
      return {
        statusCode: response.status,
        body: JSON.stringify({
          error: "Erro ao consultar a Foxbit."
        })
      };
    }

    const data = await response.json();

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
      },
      body: JSON.stringify(data)
    };
  } catch (error) {
    return {
      statusCode: 502,
      body: JSON.stringify({
        error: "Não foi possível conectar à Foxbit."
      })
    };
  }
};
