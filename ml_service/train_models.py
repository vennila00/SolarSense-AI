import json, joblib, numpy as np, pandas as pd
from xgboost import XGBRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from features import FEATURES, add_features

raw = pd.read_csv("solar_weather_india.csv", parse_dates=["date"])
df = add_features(raw)

# Time-based split: train up to 2022, test 2023-2024 (no random leakage)
train, test = df[df.date.dt.year <= 2022], df[df.date.dt.year >= 2023]
model = XGBRegressor(n_estimators=400, max_depth=6, learning_rate=0.05,
                     subsample=0.9, colsample_bytree=0.9, random_state=42)
model.fit(train[FEATURES], train["yield_kwh_kw"])

pred = model.predict(test[FEATURES])
y = test["yield_kwh_kw"]
metrics = {"MAE": float(mean_absolute_error(y, pred)),
           "RMSE": float(np.sqrt(mean_squared_error(y, pred))),
           "R2": float(r2_score(y, pred))}
print(metrics)

# Refit on all data for deployment
model.fit(df[FEATURES], df["yield_kwh_kw"])
joblib.dump({"model": model, "features": FEATURES}, "model_yield.joblib")
json.dump(metrics, open("metrics.json", "w"), indent=2)

# Monthly climatology per city (used by API when live weather isn't supplied)
clim = (df.groupby(["city", "lat", "lon", "month"])
          .agg(t2m=("t2m", "mean"), rh2m=("rh2m", "mean"), ws2m=("ws2m", "mean"),
               rain=("rain", "mean"), ghi=("ghi", "mean")).reset_index())
clim.to_json("climatology.json", orient="records")
df[df.date.dt.year >= 2023][["city", "date"] + FEATURES + ["yield_kwh_kw"]].to_csv("test_set.csv", index=False)
print("Saved model_yield.joblib, metrics.json, climatology.json")
