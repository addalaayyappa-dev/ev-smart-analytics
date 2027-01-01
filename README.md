# EV Smart Analytics: Intelligent Electric Vehicle Range and Charging Analysis

## Project Overview

EV Smart Analytics is an interactive web-based platform designed to help users explore and understand electric vehicles (EVs) and charging infrastructure in India.

The platform combines electric vehicle datasets, charging station information, and interactive Tableau visualizations to help users compare EV models, estimate charging costs, analyze driving range, and identify suitable electric vehicles based on their requirements.

## Features

- **Interactive Dashboards:** Explore EV and charging station data through Tableau visualizations.
- **EV Comparison:** Compare different electric vehicles based on important specifications.
- **Charging Cost Calculator:** Estimate charging costs based on battery capacity, charging percentage, and electricity price.
- **Range Analysis:** Understand and analyze the driving range of electric vehicles.
- **EV Recommendations:** Find suitable EV options based on budget and required driving range.
- **User-Friendly Interface:** Simple and interactive web interface for exploring EV information.

## Technologies Used

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| Flask | Web application framework |
| HTML | Web page structure |
| CSS | Styling and layout |
| JavaScript | Interactive functionality |
| Tableau Public | Data visualization and dashboards |
| CSV / Excel datasets | EV and charging station data |

## Project Structure

```text
ev-smart-analytics/
│
├── app.py
├── requirements.txt
│
├── data/
│   ├── Cheapest electric cars EV Database.csv
│   ├── ElectricCarData_Clean.csv
│   ├── electric_vehicle_charging_station_list.csv
│   └── EVIndia.csv
│
├── static/
│   ├── css/
│   │   └── styles.css
│   │
│   └── js/
│       └── scripts.js
│
└── templates/
    └── index.html
```

## Installation and Execution

Follow these steps to run the project locally.

### 1. Clone the repository

```bash
git clone https://github.com/YOUR-GITHUB-USERNAME/ev-smart-analytics.git
```

### 2. Navigate to the project folder

```bash
cd ev-smart-analytics
```

### 3. Install the required dependencies

```bash
pip install -r requirements.txt
```

### 4. Run the Flask application

```bash
python app.py
```

### 5. Open the application

Open your browser and visit:

```text
http://127.0.0.1:5000/
```

## Project Objectives

- To provide useful information about electric vehicles in India.
- To simplify the comparison of different EV models.
- To analyze charging costs and vehicle driving range.
- To visualize EV and charging station datasets.
- To help users make informed decisions when selecting electric vehicles.

## Expected Outcome

EV Smart Analytics provides a centralized and interactive platform for exploring electric vehicle information and charging-related insights. It makes EV comparison, charging cost estimation, range analysis, and vehicle selection easier through data visualization and interactive web features.

## Project Type

Academic Project – Electric Vehicle Data Analytics and Web Application Development.
