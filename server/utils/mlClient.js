const ML_SERVICE_URL = process.env.ML_SERVICE_URL || "http://127.0.0.1:8000";

async function fetchMlForecast({ location, system_kw, month }) {
  try {
    const response = await fetch(`${ML_SERVICE_URL}/predict-yield`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location,
        system_kw: Number(system_kw) || 1,
        ...(month ? { month: Number(month) } : {}),
      }),
      signal: AbortSignal.timeout(4000),
    });

    if (!response.ok) {
      throw new Error(`ML service responded with status ${response.status}`);
    }

    return await response.json();
  } catch (err) {
    console.warn("ML forecast unavailable, skipping:", err.message);
    return null;
  }
}

module.exports = { fetchMlForecast };