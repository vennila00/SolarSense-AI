"""Fetch daily NASA POWER data for Indian cities -> solar_weather_india.csv"""
import requests, pandas as pd, time

CITIES = {  # name: (lat, lon)
    "Mumbai": (19.07, 72.88), "Pune": (18.52, 73.86), "Nagpur": (21.15, 79.09),
    "Nashik": (19.99, 73.79), "Delhi": (28.61, 77.21), "Jaipur": (26.91, 75.79),
    "Ahmedabad": (23.02, 72.57), "Bengaluru": (12.97, 77.59), "Chennai": (13.08, 80.27),
    "Hyderabad": (17.38, 78.48), "Kolkata": (22.57, 88.36), "Lucknow": (26.85, 80.95),
}
PARAMS = "ALLSKY_SFC_SW_DWN,T2M,RH2M,WS2M,PRECTOTCORR"
URL = "https://power.larc.nasa.gov/api/temporal/daily/point"
START, END = "20150101", "20241231"

frames = []
for city, (lat, lon) in CITIES.items():
    print("Fetching", city)
    r = requests.get(URL, params=dict(parameters=PARAMS, community="RE", longitude=lon,
                     latitude=lat, start=START, end=END, format="JSON"), timeout=120)
    r.raise_for_status()
    p = r.json()["properties"]["parameter"]
    df = pd.DataFrame(p).reset_index().rename(columns={
        "index": "date", "ALLSKY_SFC_SW_DWN": "ghi", "T2M": "t2m",
        "RH2M": "rh2m", "WS2M": "ws2m", "PRECTOTCORR": "rain"})
    df["date"] = pd.to_datetime(df["date"], format="%Y%m%d")
    df["city"], df["lat"], df["lon"] = city, lat, lon
    frames.append(df)
    time.sleep(1)

out = pd.concat(frames)
out = out.replace(-999, pd.NA).dropna()
out.to_csv("solar_weather_india.csv", index=False)
print("Saved solar_weather_india.csv", out.shape)
