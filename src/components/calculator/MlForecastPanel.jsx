/* =========================================================
   SolarSense AI — ML Yield Forecast & Monsoon Risk Panel
   ========================================================= */

import React from 'react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { CloudRain, Cpu } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const RISK = {
  Low: { bg: 'var(--color-success-bg)', fg: 'var(--color-success)' },
  Medium: { bg: 'var(--color-warning-bg)', fg: 'var(--color-warning)' },
  High: { bg: 'var(--color-danger-bg)', fg: 'var(--color-danger)' },
};

export default function MlForecastPanel({ mlForecast }) {
  if (!mlForecast) return null;
  const isMl = mlForecast.source === 'ml';
  const series = mlForecast.monthlyYieldKwhSeries;
  const risk = RISK[mlForecast.monsoonRisk];

  const data = series && {
    labels: MONTHS,
    datasets: [{
      label: 'Predicted generation (kWh)',
      data: series,
      backgroundColor: MONTHS.map((_, i) =>
        i >= 5 && i <= 8 ? 'rgba(215, 166, 74, 0.9)' : 'rgba(35, 75, 56, 0.85)'),
      borderRadius: 4,
    }],
  };

  return (
    <div style={styles.panel} className="animate-fade-in">
      <div style={styles.header}>
        <div style={styles.titleRow}>
          <Cpu size={18} color="var(--color-forest-green)" />
          <h4 style={styles.title}>ML Yield Forecast & Monsoon Risk</h4>
        </div>
        <span className={`badge ${isMl ? 'badge-forest' : 'badge-sage'}`}>
          {isMl ? 'XGBoost model' : 'Rule-based estimate'}
        </span>
      </div>

      <div style={styles.grid}>
        <Stat label="Predicted this month" value={`${mlForecast.monthlyYieldKwh} kWh`} />
        <Stat label="Predicted per year" value={`${Math.round(mlForecast.annualYieldKwh)} kWh`} />
        <Stat label="Daily yield" value={`${mlForecast.dailyYieldPerKw} kWh/kW`} />
        {mlForecast.monsoonRisk && (
          <div style={styles.stat}>
            <span style={styles.label}><CloudRain size={13} /> Monsoon yield drop</span>
            <span style={styles.value}>{mlForecast.monsoonDropPct}%</span>
            <span style={{ ...styles.pill, background: risk?.bg, color: risk?.fg }}>
              {mlForecast.monsoonRisk} risk
            </span>
          </div>
        )}
      </div>

      {data && (
        <div style={{ height: 240 }}>
          <Bar data={data} options={{
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { title: { display: true, text: 'kWh / month' } } },
          }} />
        </div>
      )}
      <p style={styles.note}>
        {isMl
          ? `Trained on NASA POWER weather data (reference: ${mlForecast.reference_city}). Gold bars = monsoon months (Jun–Sep). Estimates only.`
          : 'ML service unavailable or location not covered — showing the standard estimate.'}
      </p>
    </div>
  );
}

const Stat = ({ label, value }) => (
  <div style={styles.stat}>
    <span style={styles.label}>{label}</span>
    <span style={styles.value}>{value}</span>
  </div>
);

const styles = {
  panel: { backgroundColor: '#FAF9F5', border: '1px solid var(--color-soft-sand)',
    borderRadius: 'var(--radius-lg)', padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' },
  titleRow: { display: 'flex', alignItems: 'center', gap: '0.5rem' },
  title: { margin: 0, fontFamily: 'var(--font-headings)', color: 'var(--color-deep-evergreen)' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '1rem' },
  stat: { background: 'var(--color-pure-white)', border: '1px solid var(--color-soft-sand)',
    borderRadius: 'var(--radius-md, 10px)', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' },
  label: { fontSize: '0.78rem', color: 'var(--color-muted-stone)', display: 'flex', alignItems: 'center', gap: 4 },
  value: { fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-warm-charcoal)' },
  pill: { alignSelf: 'flex-start', fontSize: '0.75rem', fontWeight: 600, padding: '2px 10px', borderRadius: 999 },
  note: { margin: 0, fontSize: '0.78rem', color: 'var(--color-muted-stone)' },
};
