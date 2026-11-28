import json, datetime, joblib, numpy as np, pandas as pd
from typing import Optional
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="SolarSense ML Service")
bundle = joblib.load("model_yield.joblib")
MODEL, FEATURES = bundle["model"], bundle["features"]
CLIM = pd.DataFrame(json.load(open("climatology.json")))
DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
WINTER = [12, 1, 2]
SUMMER = [3, 4, 5]
MONSOON = [6, 7, 8, 9]

# Free-text location (as typed in the calculator) -> nearest trained city
CITY_KEYS = {
    "Mumbai": ["mumbai", "thane", "navi mumbai", "panaji", "goa", "kochi", "kerala"],
    "Pune": ["pune", "kolhapur", "solapur", "satara"],
    "Nagpur": ["nagpur", "raipur", "bhopal", "indore", "gwalior", "aurangabad"],
    "Nashik": ["nashik"],
    "Delhi": ["delhi", "gurgaon", "gurugram", "faridabad", "noida", "chandigarh", "amritsar", "ludhiana"],
    "Jaipur": ["jaipur", "jodhpur", "udaipur", "bikaner", "ajmer"],
    "Ahmedabad": ["ahmedabad", "surat", "vadodara", "rajkot"],
    "Bengaluru": ["bangalore", "bengaluru", "mysore", "mysuru"],
    "Chennai": ["chennai", "coimbatore", "madurai"],
    "Hyderabad": ["hyderabad", "vijayawada", "visakhapatnam", "vizag"],
    "Kolkata": ["kolkata", "bhubaneswar", "ranchi", "guwahati", "patna"],
    "Lucknow": ["lucknow", "kanpur", "varanasi"],
}
STATE_KEYS = {
    "Mumbai": ["maharashtra", "goa", "dadra", "nagar haveli", "daman", "diu"],
    "Nagpur": ["madhya pradesh", "chhattisgarh"],
    "Delhi": [
        "haryana",
        "punjab",
        "himachal pradesh",
        "uttarakhand",
        "jammu",
        "kashmir",
        "ladakh",
        "chandigarh",
    ],
    "Jaipur": ["rajasthan"],
    "Ahmedabad": ["gujarat"],
    "Bengaluru": ["karnataka", "kerala", "lakshadweep"],
    "Chennai": ["tamil nadu", "puducherry", "pondicherry", "andaman", "nicobar"],
    "Hyderabad": ["telangana", "andhra pradesh", "andhra"],
    "Kolkata": [
        "west bengal",
        "odisha",
        "jharkhand",
        "assam",
        "bihar",
        "meghalaya",
        "manipur",
        "mizoram",
        "nagaland",
        "tripura",
        "arunachal pradesh",
        "sikkim",
    ],
    "Lucknow": ["uttar pradesh"],
}

def _match(loc, table):
    best, blen = None, 0
    for city, kws in table.items():
        for k in kws:
            if k in loc and len(k) > blen:
                best, blen = city, len(k)
    return best

def resolve_city(location: str):
    loc = (location or "").lower()
    return _match(loc, CITY_KEYS) or _match(loc, STATE_KEYS)

class Req(BaseModel):
    location: str
    system_kw: float = Field(default=1.0, gt=0)
    month: Optional[int] = Field(default=None, ge=1, le=12)

def monthly_curve(city):
    c = CLIM[CLIM.city == city].sort_values("month")
    m = c.month.values
    X = pd.DataFrame({
        "lat": c.lat.values,
        "lon": c.lon.values,
        "month": m,
        "doy_sin": np.sin(2 * np.pi * (m * 30.4 - 15) / 365.25),
        "doy_cos": np.cos(2 * np.pi * (m * 30.4 - 15) / 365.25),
        "t2m": c.t2m.values,
        "rh2m": c.rh2m.values,
        "ws2m": c.ws2m.values,
        "rain": c.rain.values,
        "ghi_lag1": c.ghi.values,
        "ghi_roll7": c.ghi.values,
    })
    return MODEL.predict(X[FEATURES])

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/predict-yield")
def predict(r: Req):
    city = resolve_city(r.location)
    if city is None:
        raise HTTPException(404, "Location not covered by trained model")
    month = r.month or datetime.date.today().month
    y = monthly_curve(city)  # kWh/kW/day, months 1..12
    daily, peak = float(y[month - 1]), float(y.max())
    mon_avg = float(np.mean([y[m - 1] for m in MONSOON]))
    drop = round((1 - mon_avg / peak) * 100, 1)
    risk = "Low" if drop < 15 else "Medium" if drop < 30 else "High"
    monthly_kwh = [round(float(v) * DAYS[i] * r.system_kw, 1) for i, v in enumerate(y)]

    winter_avg = round(float(np.mean([monthly_kwh[m - 1] for m in WINTER])), 1)
    summer_avg = round(float(np.mean([monthly_kwh[m - 1] for m in SUMMER])), 1)
    monsoon_avg = round(float(np.mean([monthly_kwh[m - 1] for m in MONSOON])), 1)

    return {
        "source": "ml",
        "model": "XGBRegressor",
        "reference_city": city,
        "month": month,
        "dailyYieldPerKw": round(daily, 3),
        "monthlyYieldKwh": monthly_kwh[month - 1],
        "annualYieldKwh": round(sum(monthly_kwh), 1),
        "peakDailyYieldPerKw": round(peak, 3),
        "monthDropVsPeakPct": round((1 - daily / peak) * 100, 1),
        "monsoonDropPct": drop,
        "monsoonRisk": risk,
        "monthlyYieldKwhSeries": monthly_kwh,
        "seasonalYieldKwh": {
            "winter": winter_avg,
            "summer": summer_avg,
            "monsoon": monsoon_avg,
        },
    }

# run: uvicorn app:app --port 8000