# AO / NOC Live Command Dashboard

**Live Demo:** https://v4ishuuu.github.io/AO-NOC-Live-Command-Dashboard/

![AO/NOC Dashboard](assets/dashboard-preview.png)

> **Data Disclaimer:** All metrics in this repository are synthetic/simulated operational data modeled on major Indian metro hubs (`DEL`, `BOM`, `BLR`, `HYD`, `MAA`, `CCU`) for portfolio demonstration—not live airline or ATC feeds.

## Overview

A static front-end prototype for Airport Operations (AO) and Network Operations Center (NOC) monitoring, built with HTML5, CSS3, JavaScript, and D3.js v7. It supports hub and lookback-window filtering, SLA comparison, delay root-cause breakdowns, an at-risk route watchlist, and CSV export.

## Metric Definitions

- **D0 (Departure Zero):** Percentage of flights departing on or before scheduled pushback time.
- **A14:** Percentage of flights arriving within 14 minutes of scheduled arrival time.
- **Turnaround Time:** Average ground time (in minutes) between arrival chocks-in and next departure pushback.
- **Load Factor:** Occupied seat capacity expressed as a percentage.
- **Delay Root Causes (Minutes):**
  - `carrier`: Airline-controlled operational/crew/dispatch delays.
  - `late_aircraft`: Propagated delays from an incoming aircraft running behind schedule.
  - `weather`: Meteorological impacts at origin, destination, or en route.
  - `nas_atc`: Airspace flow programs, runway congestion, or air traffic control constraints.
  - `security`: Security screening or regulatory hold delays.

## Local Run & Architecture

Run a local static server from the project root (avoids `file://` fetch restrictions):

```bash
python3 -m http.server 8000
