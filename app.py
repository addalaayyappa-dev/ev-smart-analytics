from flask import Flask, render_template, jsonify, request
import pandas as pd

from pathlib import Path
import re, json, uuid

app = Flask(__name__)
DATA = Path(__file__).parent / "data"

def clean_num(value):
    if pd.isna(value):
        return None
    m = re.search(r"[-+]?\d*\.?\d+", str(value).replace(",", ""))
    return float(m.group()) if m else None

def load_data():
    ev_india = pd.read_csv(DATA / "EVIndia (1).csv")
    ev_global = pd.read_csv(DATA / "ElectricCarData_Clean (1).csv")
    charging = pd.read_csv(DATA / "electric_vehicle_charging_station_list (1).csv")

    # Normalize India EV data
    ev_india["price_lakh"] = pd.to_numeric(ev_india["PriceRange(Lakhs)"], errors="coerce")
    ev_india["range_km"] = ev_india["Range"].map(clean_num)
    ev_india["capacity_text"] = ev_india["Capacity"].astype(str)
    ev_india["car"] = ev_india["Car"].astype(str).str.strip()

    # Normalize global EV data used for technical visualizations
    ev_global["brand"] = ev_global["Brand"].astype(str).str.strip()
    ev_global["model"] = ev_global["Model"].astype(str).str.strip()
    for col in ["TopSpeed_KmH","Range_Km","Efficiency_WhKm","PriceEuro","Seats"]:
        ev_global[col] = pd.to_numeric(ev_global[col], errors="coerce")

    charging["region"] = charging["region"].astype(str).str.strip()
    charging["type"] = charging["type"].astype(str).str.strip()

    return ev_india, ev_global, charging

EV_INDIA, EV_GLOBAL, CHARGING = load_data()

@app.route("/")
def index():
    return render_template("index.html")

@app.get("/api/dashboard")
def dashboard():
    # Charging stations by region
    region = CHARGING.groupby("region").size().sort_values(ascending=False).head(12)
    charger_type = CHARGING.groupby("type").size().sort_values(ascending=False)

    # EV price/range for India
    india = EV_INDIA.dropna(subset=["price_lakh","range_km"]).sort_values("price_lakh")

    # Top speed by brand
    speed = EV_GLOBAL.dropna(subset=["TopSpeed_KmH"]).groupby("brand")["TopSpeed_KmH"].max().sort_values(ascending=False).head(12)

    # Body style distribution
    body = EV_GLOBAL["BodyStyle"].fillna("Unknown").value_counts()

    # Powertrain distribution
    power = EV_GLOBAL["PowerTrain"].fillna("Unknown").value_counts()

    return jsonify({
        "charging_region": {"labels": region.index.tolist(), "values": region.astype(int).tolist()},
        "charging_type": {"labels": charger_type.index.tolist(), "values": charger_type.astype(int).tolist()},
        "india_price": {"labels": india["car"].tolist(), "values": india["price_lakh"].round(2).tolist()},
        "india_range": {"labels": india["car"].tolist(), "values": india["range_km"].round(0).tolist()},
        "top_speed": {"labels": speed.index.tolist(), "values": speed.round(0).astype(int).tolist()},
        "body_style": {"labels": body.index.tolist(), "values": body.astype(int).tolist()},
        "powertrain": {"labels": power.index.tolist(), "values": power.astype(int).tolist()}
    })

@app.get("/api/evs")
def evs():
    rows = EV_INDIA[[
        "car",
        "Style",
        "range_km",
        "price_lakh",
        "Transmission",
        "capacity_text",
        "BaseModel",
        "TopModel"
    ]].copy()

    rows = rows.rename(columns={
        "Style": "style",
        "Transmission": "transmission",
        "BaseModel": "baseModel",
        "TopModel": "topModel"
    })

    # Convert NaN values to None so the response is valid JSON
    rows = rows.astype(object).where(pd.notna(rows), None)

    return jsonify(rows.to_dict(orient="records"))

@app.post("/api/compare")
def compare():
    payload = request.get_json(silent=True) or {}
    cars = payload.get("cars", [])

    if not cars:
        return jsonify([])

    rows = EV_INDIA[
        EV_INDIA["car"].isin(cars)
    ].copy()

    rows = rows[[
        "car",
        "price_lakh",
        "range_km",
        "Style",
        "Transmission",
        "capacity_text"
    ]]

    rows = rows.rename(columns={
        "Style": "style",
        "Transmission": "transmission"
    })

    # Convert NaN values to None
    rows = rows.astype(object).where(pd.notna(rows), None)

    return jsonify(rows.to_dict(orient="records"))

@app.post("/api/recommend")
def recommend():
    payload = request.get_json(silent=True) or {}

    try:
        budget = float(payload.get("budget", 0))
        minimum_range = float(payload.get("range", 0))
    except (TypeError, ValueError):
        return jsonify([])

    if budget <= 0 or minimum_range < 0:
        return jsonify([])

    rows = EV_INDIA[
        (EV_INDIA["price_lakh"] <= budget) &
        (EV_INDIA["range_km"].notna()) &
        (EV_INDIA["range_km"] >= minimum_range)
    ].copy()

    rows = rows.sort_values(
        ["price_lakh", "range_km"],
        ascending=[True, False]
    ).head(10)

    rows = rows[[
        "car",
        "price_lakh",
        "range_km",
        "Style",
        "capacity_text"
    ]]

    rows = rows.rename(columns={
        "Style": "style"
    })

    rows = rows.astype(object).where(pd.notna(rows), None)

    return jsonify(rows.to_dict(orient="records"))

@app.post("/api/charging-cost")
def charging_cost():
    payload = request.get_json(silent=True) or {}

    try:
        battery = float(payload.get("battery_kwh", 0))
        start = float(payload.get("start_percent", 0))
        end = float(payload.get("end_percent", 0))
        rate = float(payload.get("rate", 0))
    except (TypeError, ValueError):
        return jsonify({"energy_kwh": 0, "cost": 0})

    if end <= start or battery <= 0 or rate < 0:
        return jsonify({"energy_kwh": 0, "cost": 0})

    # Net energy required
    energy = battery * (end - start) / 100

    # Include 10% charging loss
    gross_energy = energy / 0.90

    cost = gross_energy * rate

    return jsonify({
        "energy_kwh": round(gross_energy, 2),
        "cost": round(cost, 2)
    })

@app.get("/api/share")
def share():
    # Simple share-code endpoint: the client stores the dashboard state in the URL.
    return jsonify({"ok": True})

if __name__ == "__main__":
    app.run(debug=True)
