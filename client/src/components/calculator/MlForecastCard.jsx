import React from "react";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function MlForecastCard({ forecast, mlForecast, data }) {
  const info = forecast || mlForecast || data?.mlForecast || data || null;
  if (!info || typeof info !== "object") return null;

  const rawSeries = Array.isArray(info.monthlyYieldKwhSeries)
    ? info.monthlyYieldKwhSeries
    : Array.isArray(info.monthlyYieldKwh)
    ? info.monthlyYieldKwh
    : [];

  const series = rawSeries.map((val) => {
    const num = Number(val);
    return Number.isFinite(num) ? num : 0;
  });

  const maxVal = series.length > 0 ? Math.max(...series, 1) : 1;
  const risk = info.monsoonRisk || "Low";

  const riskBadgeStyle =
    risk === "High"
      ? { backgroundColor: "#fee2e2", color: "#991b1b", border: "1px solid #fca5a5" }
      : risk === "Medium"
      ? { backgroundColor: "#fef3c7", color: "#92400e", border: "1px solid #fcd34d" }
      : { backgroundColor: "#dcfce7", color: "#166534", border: "1px solid #86efac" };

  const statCardStyle = {
    padding: "12px",
    borderRadius: "10px",
    backgroundColor: "rgba(0, 0, 0, 0.04)",
  };

  return (
    <div
      style={{
        marginTop: "24px",
        padding: "20px",
        borderRadius: "14px",
        backgroundColor: "var(--bg-card, #ffffff)",
        border: "1px solid var(--border-color, #e5e7eb)",
        color: "var(--text-primary, #111827)",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          marginBottom: "16px",
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 600 }}>
            ML Solar Yield &amp; Monsoon Forecast
          </h3>
          <p style={{ margin: "4px 0 0", fontSize: "12px", opacity: 0.75 }}>
            Model: {info.model || "XGBRegressor"} • Reference City:{" "}
            <strong>{info.reference_city || "N/A"}</strong>
          </p>
        </div>

        <span
          style={{
            ...riskBadgeStyle,
            padding: "6px 12px",
            borderRadius: "999px",
            fontSize: "12px",
            fontWeight: 600,
          }}
        >
          Monsoon Risk: {risk}
          {typeof info.monsoonDropPct === "number" ? ` (${info.monsoonDropPct}% drop)` : ""}
        </span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
          gap: "12px",
          marginBottom: "20px",
        }}
      >
        <div style={statCardStyle}>
          <div style={{ fontSize: "12px", opacity: 0.7 }}>Daily Yield / kW</div>
          <div style={{ fontSize: "16px", fontWeight: 700, marginTop: "4px" }}>
            {info.dailyYieldPerKw != null ? `${info.dailyYieldPerKw} kWh` : "—"}
          </div>
        </div>

        <div style={statCardStyle}>
          <div style={{ fontSize: "12px", opacity: 0.7 }}>Selected Month Yield</div>
          <div style={{ fontSize: "16px", fontWeight: 700, marginTop: "4px" }}>
            {typeof info.monthlyYieldKwh === "number" ? `${info.monthlyYieldKwh} kWh` : "—"}
          </div>
        </div>

        <div style={statCardStyle}>
          <div style={{ fontSize: "12px", opacity: 0.7 }}>Annual Yield</div>
          <div style={{ fontSize: "16px", fontWeight: 700, marginTop: "4px" }}>
            {info.annualYieldKwh != null ? `${info.annualYieldKwh} kWh` : "—"}
          </div>
        </div>

        <div style={statCardStyle}>
          <div style={{ fontSize: "12px", opacity: 0.7 }}>Peak Daily / kW</div>
          <div style={{ fontSize: "16px", fontWeight: 700, marginTop: "4px" }}>
            {info.peakDailyYieldPerKw != null ? `${info.peakDailyYieldPerKw} kWh` : "—"}
          </div>
        </div>
      </div>

      {series.length > 0 && (
        <div>
          <div style={{ fontSize: "12px", fontWeight: 600, opacity: 0.75, marginBottom: "10px" }}>
            12-Month Estimated Generation (kWh) — Amber = Monsoon (Jun–Sep)
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(12, minmax(0, 1fr))",
              gap: "8px",
              alignItems: "end",
              height: "160px",
              paddingTop: "20px",
            }}
          >
            {MONTHS.map((label, idx) => {
              const val = series[idx] ?? 0;
              const barPx = Math.max(8, Math.round((val / maxVal) * 110));
              const isMonsoon = [5, 6, 7, 8].includes(idx);
              return (
                <div
                  key={label}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "flex-end",
                    height: "100%",
                  }}
                >
                  <span style={{ fontSize: "10px", opacity: 0.8, marginBottom: "4px" }}>
                    {Math.round(val)}
                  </span>
                  <div
                    style={{
                      width: "100%",
                      height: `${barPx}px`,
                      borderRadius: "6px 6px 0 0",
                      backgroundColor: isMonsoon ? "#d97706" : "#15803d",
                    }}
                    title={`${label}: ${val} kWh`}
                  />
                  <span style={{ fontSize: "11px", fontWeight: 500, marginTop: "6px" }}>
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}