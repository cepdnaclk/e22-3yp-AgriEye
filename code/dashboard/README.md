# AgriEye Web Dashboard

A modern, minimal, farmer-friendly React + TypeScript + Vite dashboard for **AI-Assisted Automated Irrigation & Climate Control** in greenhouses.

## Features

- **Water Valve & Exhaust Fan Controls**: One-tap timed irrigation (`5 min` / `10 min` / `Stop`), fan speed selection (`Off` / `50%` / `75%` / `100%`), `AI Auto` vs `Manual Override` mode, and an accessible **Stop All** emergency button.
- **Live Greenhouse Sensors**: Soil moisture (capacitive probe), air temperature & relative humidity (DHT22), and light intensity (BH1750) with crop-specific target bars and a 24-hour trend chart.
- **AI Decision Advisor**: Evaluates soil moisture, temperature, humidity, and light together to recommend or actuate irrigation and ventilation with human-readable explanations.
- **Crop & Growth Stage Profiles**: Presets for Tomato, Bell Pepper, Leaf Lettuce, and Cucumber across Seedling, Vegetative, Flowering, and Fruiting stages.
- **Safety & Failsafe Protection**: Hardcoded maximum irrigation cycle caps, emergency high/low temperature rules, and an offline failsafe mode that locks the water valve closed if the ESP32/MQTT link drops.
- **Web Security Essentials**:
  - Salted **PBKDF2-SHA256** (100,000 iterations) password hashing via Web Crypto API.
  - Ephemeral session & CSRF token management with configurable idle auto-lock.
  - Brute-force sign-in rate limiting (60-second cooldown after 5 failed attempts).
  - Role-based access control (`Farm Owner` vs `View-Only Helper`).
  - Input sanitization, bounded safety validation, TLS-enforced MQTT/API URL checks, ErrorBoundary, and HTTP security headers (`CSP`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`).

## Demo Accounts

- **Farm Owner (full control):** `farmer@agrieye.lk` / `Greenhouse!2026`
- **View-Only Helper:** `helper@agrieye.lk` / `HelperView!2026`

## Commands

```bash
npm install
npm run dev
npm test
npm run build
```
