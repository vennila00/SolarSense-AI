# Aavishkar notes (show ONLY Slot Number – no names/college/university)

## Poster 1m x 1m (sections)
Title | Problem | Data (NASA POWER, 12 cities) | Method (XGBoost, features) | Results (MAE/RMSE/R² + 3 charts) | Monsoon risk | System architecture (React→Express→FastAPI, fallback) | Conclusion

## 3-min poster talk
0:00 problem · 0:30 data+model · 1:15 charts · 2:00 monsoon risk + live demo · 2:40 impact

## 7-min podium (bell at 6:00, grace 15 s → aim to finish at 6:30)
1 Problem (45s) · 2 Architecture (60s) · 3 Data & features (60s) · 4 Model & metrics (75s) · 5 Charts (60s) · 6 Monsoon analysis (45s) · 7 Live demo/fallback (45s) · 8 Conclusion & future work (30s)

## Likely judge questions
- Why not use same-day irradiance as input? → avoids leakage; we use past irradiance + weather + season.
- How is yield target defined? → PVWatts-style: GHI × performance ratio with temperature derating (NASA gives weather, not plant output).
- Why time-based split? → forecasting realism; no future data in training.
- What if ML is down? → Express falls back to rule-based calc.
- Limitations → derived target, no shading/panel-specific data; next step: validate against real plant data.
