import numpy as np, pandas as pd

FEATURES = ["lat","lon","month","doy_sin","doy_cos","t2m","rh2m","ws2m","rain","ghi_lag1","ghi_roll7"]
MONSOON = [6, 7, 8, 9]

def add_target(df):
    """Yield (kWh per kW per day), PVWatts-style: GHI x performance ratio with temperature derating.
    NASA POWER gives weather, not plant output, so the target is derived from a standard physical model."""
    tcell = df["t2m"] + 25 * (df["ghi"] / 8.0)
    pr = 0.82 * (1 - 0.004 * (tcell - 25)).clip(0.6, 1.0)
    df["yield_kwh_kw"] = df["ghi"] * pr
    return df

def add_features(df):
    df = df.sort_values(["city", "date"]).copy()
    df["date"] = pd.to_datetime(df["date"])
    df["month"] = df["date"].dt.month
    doy = df["date"].dt.dayofyear
    df["doy_sin"] = np.sin(2 * np.pi * doy / 365.25)
    df["doy_cos"] = np.cos(2 * np.pi * doy / 365.25)
    g = df.groupby("city")["ghi"]
    # Past irradiance only (shifted) -> no leakage from same-day GHI
    df["ghi_lag1"] = g.shift(1)
    df["ghi_roll7"] = g.transform(lambda s: s.shift(1).rolling(7).mean())
    df = add_target(df)
    return df.dropna(subset=FEATURES + ["yield_kwh_kw"])
