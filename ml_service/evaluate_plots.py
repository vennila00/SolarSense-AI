import joblib, json, pandas as pd, numpy as np, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

bundle = joblib.load("model_yield.joblib"); model, F = bundle["model"], bundle["features"]
test = pd.read_csv("test_set.csv", parse_dates=["date"])
test["pred"] = model.predict(test[F])
m = json.load(open("metrics.json"))
plt.rcParams.update({"font.size": 14})

# 1. Actual vs predicted
plt.figure(figsize=(7, 7))
plt.scatter(test.yield_kwh_kw, test.pred, s=4, alpha=.35, color="#f59e0b")
lim = [0, test.yield_kwh_kw.max() + .3]; plt.plot(lim, lim, "k--", lw=1)
plt.xlabel("Actual yield (kWh/kW/day)"); plt.ylabel("Predicted yield (kWh/kW/day)")
plt.title(f"Actual vs Predicted  (R²={m['R2']:.3f}, MAE={m['MAE']:.3f})")
plt.tight_layout(); plt.savefig("actual_vs_predicted.png", dpi=200); plt.close()

# 2. Feature importance
imp = pd.Series(model.feature_importances_, index=F).sort_values()
plt.figure(figsize=(8, 6)); imp.plot.barh(color="#0ea5e9")
plt.title("XGBoost Feature Importance"); plt.tight_layout()
plt.savefig("feature_importance.png", dpi=200); plt.close()

# 3. Monthly yield curve (Mumbai / Pune / Nagpur) with monsoon band
test["month"] = test.date.dt.month
plt.figure(figsize=(9, 6))
for c in ["Mumbai", "Pune", "Nagpur"]:
    s = test[test.city == c].groupby("month").pred.mean()
    plt.plot(s.index, s.values, marker="o", label=c)
plt.axvspan(5.5, 9.5, color="grey", alpha=.2, label="Monsoon (Jun–Sep)")
plt.xticks(range(1, 13), list("JFMAMJJASOND"))
plt.xlabel("Month"); plt.ylabel("Predicted yield (kWh/kW/day)")
plt.title("Monthly Predicted Solar Yield – Maharashtra"); plt.legend()
plt.tight_layout(); plt.savefig("monthly_yield_curve.png", dpi=200); plt.close()
print("Saved 3 plots")
