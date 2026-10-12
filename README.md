# AI-Assisted Automated Irrigation & Climate Control for Greenhouses

A low-cost, AI-assisted monitoring and control system for greenhouses. It reads soil moisture, air temperature, humidity and light together, then decides when to irrigate, ventilate or cool. The system will be installed in a real commercial greenhouse and compared against conventional threshold-based control over a full growing cycle.

## Problem

Most automated greenhouse systems use fixed schedules or single limits (for example, irrigate when soil moisture drops below 30%). They react late, ignore how environmental factors affect each other, and can waste water and energy. Advanced systems exist but are too expensive for small and medium farmers.

## What we are building

- **Sensing:** ESP32 boards with capacitive soil moisture sensors, DHT22 (temperature and humidity) and BH1750 (light)
- **Communication:** readings sent to a cloud server over MQTT
- **AI model:** trained with Python, pandas and scikit-learn to choose the best times to irrigate, ventilate or cool
- **Actuation:** relay-controlled 3/4" solenoid water valve and AC exhaust fan
- **Safety:** hardcoded limits and safe backup behaviour on sensor or network failure
- **Monitoring:** Node-RED or Grafana dashboards

## Objectives

1. Collect continuous soil moisture, temperature, humidity and light data
2. Train an AI model on the greenhouse's behaviour
3. Actuate devices automatically, with settings adjustable per crop and growth stage
4. Keep the system reliable with safe fallback behaviour
5. Compare performance, water use and plant health against threshold-based control

## Team

| Name | Index no. | Email |
|------|-----------|-------|
| S.M.L.E Senadhipathi | E/22/364 | e22364@eng.pdn.ac.lk |
| G.K.M Jayanga | E/22/159 | e22159@eng.pdn.ac.lk |
| D.D.S.K. Gunawardhana | E/22/125 | e22125@eng.pdn.ac.lk |
| D.D Abeysinghe | E/22/004 | e22004@eng.pdn.ac.lk |

## Supervisors

| Dr. Suneth Namal Karunarathna | namal@eng.pdn.ac.lk |

## Links

- Project page: [https://probable-carnival-lklnrmq.pages.github.io/]
