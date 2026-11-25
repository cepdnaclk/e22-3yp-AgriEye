import { CROP_PROFILES } from '../data/cropProfiles';
import type {
  AiRecommendation,
  CropId,
  ExhaustFanState,
  GrowthStage,
  SafetyConfig,
  SensorReading,
  WaterValveState,
} from '../types/greenhouse';

/**
 * Generates realistic 24-hour greenhouse telemetry history (hourly points)
 * matching ESP32 + Capacitive Soil + DHT22 + BH1750 sensors.
 */
export function generateInitialHistory(now = new Date()): SensorReading[] {
  const points: SensorReading[] = [];
  for (let i = 23; i >= 0; i -= 1) {
    const t = new Date(now.getTime() - i * 60 * 60 * 1000);
    const hour = t.getHours();
    // Diurnal sunlight curve peaking around 13:00
    const sunFactor = Math.max(0, Math.sin(((hour - 6) / 12) * Math.PI));
    const lightLux = hour >= 6 && hour <= 18 ? Math.round(2500 + sunFactor * 41000) : 120;
    const temperature = Number((20.5 + sunFactor * 10.2 + Math.sin(i * 0.7) * 0.6).toFixed(1));
    const humidity = Number((78 - sunFactor * 20 + Math.cos(i * 0.5) * 2).toFixed(1));
    // Soil dries during midday, boosted by morning irrigation around 07:00
    const morningBoost = hour >= 7 && hour <= 10 ? 12 : 0;
    const soilMoisture = Number(
      Math.max(44, Math.min(78, 60 + morningBoost - sunFactor * 12 + Math.sin(i * 0.4) * 1.5)).toFixed(1)
    );

    points.push({
      timestamp: t.toISOString(),
      soilMoisture,
      temperature,
      humidity,
      lightLux,
      waterFlowLpm: hour === 7 ? 4.2 : 0,
    });
  }
  return points;
}

/**
 * Multi-factor AI decision model (mirrors Python scikit-learn decision logic).
 * Combines soil moisture, temperature, humidity, and light intensity together
 * rather than reacting to a single fixed threshold.
 */
export function evaluateAiDecision(
  reading: SensorReading,
  cropId: CropId,
  stage: GrowthStage
): AiRecommendation {
  const profile = CROP_PROFILES[cropId].stages[stage];

  const moistureTargetMid = (profile.soilMoisture.min + profile.soilMoisture.max) / 2;
  const tempMax = profile.temperature.max;
  const humidityMax = profile.humidity.max;

  // Estimate evapotranspiration stress from light + temperature + low humidity
  const heatLoad = Math.max(0, reading.temperature - profile.temperature.min);
  const lightLoad = reading.lightLux / 40000;
  const drynessGap = Math.max(0, profile.soilMoisture.min - reading.soilMoisture);
  const etScore = heatLoad * 0.45 + lightLoad * 3.2 + (100 - reading.humidity) * 0.04;

  const evapotranspirationIndex: AiRecommendation['evapotranspirationIndex'] =
    etScore > 6.5 ? 'High' : etScore > 3.5 ? 'Moderate' : 'Low';

  // Proactive irrigation: irrigate slightly before hitting hard lower bound if ET is high
  const proactiveMoistureTrigger =
    evapotranspirationIndex === 'High' ? profile.soilMoisture.min + 3 : profile.soilMoisture.min;

  const needsWater = reading.soilMoisture <= proactiveMoistureTrigger;
  const needsCooling = reading.temperature > tempMax || (reading.humidity > humidityMax + 4 && reading.temperature > profile.temperature.min + 2);

  const suggestedWaterMinutes = needsWater
    ? Math.max(4, Math.min(14, Math.round(5 + drynessGap * 0.7 + (evapotranspirationIndex === 'High' ? 2 : 0))))
    : 0;

  const tempExcess = Math.max(0, reading.temperature - tempMax);
  const suggestedFanSpeed = needsCooling
    ? tempExcess >= 3 || reading.humidity > humidityMax + 8
      ? 100
      : 75
    : 0;

  let action: AiRecommendation['action'] = 'optimal';
  let headline = 'Conditions are balanced — no action needed';
  let reasoning = `Soil moisture (${reading.soilMoisture.toFixed(1)}%) and air climate (${reading.temperature.toFixed(
    1
  )}°C, ${reading.humidity.toFixed(0)}%) sit inside the ${CROP_PROFILES[cropId].name} (${profile.label}) target band.`;

  if (needsWater && needsCooling) {
    action = 'irrigate_and_ventilate';
    headline = `Irrigate ${suggestedWaterMinutes} min & run fan at ${suggestedFanSpeed}%`;
    reasoning = `Soil moisture (${reading.soilMoisture.toFixed(1)}%) is dropping under ${evapotranspirationIndex.toLowerCase()} light/heat load (${Math.round(
      reading.lightLux
    ).toLocaleString()} lux), while temperature (${reading.temperature.toFixed(1)}°C) exceeds ${tempMax}°C.`;
  } else if (needsWater) {
    action = 'irrigate';
    headline = `Recommended ${suggestedWaterMinutes}-min drip irrigation`;
    reasoning = `Soil moisture (${reading.soilMoisture.toFixed(
      1
    )}%) reached the proactive threshold (${proactiveMoistureTrigger}%), ahead of peak moisture stress near ${moistureTargetMid.toFixed(
      0
    )}% target.`;
  } else if (needsCooling) {
    action = 'ventilate';
    headline = `Run exhaust fan at ${suggestedFanSpeed}%`;
    reasoning =
      reading.temperature > tempMax
        ? `Air temperature (${reading.temperature.toFixed(1)}°C) is above the ${tempMax}°C upper limit for ${CROP_PROFILES[cropId].name}.`
        : `Humidity (${reading.humidity.toFixed(0)}%) is elevated above ${humidityMax}%; ventilation reduces fungal risk.`;
  }

  // Deterministic confidence score between 86% and 97%
  const confidence = Math.min(97, Math.max(86, Math.round(90 + Math.abs(reading.soilMoisture - moistureTargetMid) * 0.35)));

  return {
    action,
    headline,
    reasoning,
    confidence,
    suggestedWaterMinutes,
    suggestedFanSpeed,
    evapotranspirationIndex,
    waterSavedVsThresholdPercent: 22,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Advances simulated greenhouse physics by one tick (2 seconds = ~2 simulated minutes of crop dynamics).
 */
export function simulateNextReading(
  prev: SensorReading,
  valve: WaterValveState,
  fan: ExhaustFanState,
  safety: SafetyConfig
): {
  reading: SensorReading;
  safetyTriggeredMessage: string | null;
  forceFanOn: boolean;
  forceValveOff: boolean;
} {
  let safetyTriggeredMessage: string | null = null;
  let forceFanOn = false;
  let forceValveOff = false;

  // Realistic small environmental drift
  const lightDelta = (Math.random() - 0.5) * 450;
  const lightLux = Math.round(Math.max(100, Math.min(55000, prev.lightLux + lightDelta)));

  const solarWarming = (lightLux / 45000) * 0.14;
  const fanCooling = fan.isOn ? (fan.speedPercent / 100) * 0.32 : 0;
  const temperature = Number(
    Math.max(12, Math.min(44, prev.temperature + solarWarming - fanCooling + (Math.random() - 0.48) * 0.12)).toFixed(1)
  );

  const irrigationHumidityGain = valve.isOpen ? 0.25 : 0;
  const fanHumidityDrop = fan.isOn ? (fan.speedPercent / 100) * 0.35 : 0;
  const humidity = Number(
    Math.max(35, Math.min(95, prev.humidity + irrigationHumidityGain - fanHumidityDrop + (Math.random() - 0.5) * 0.3)).toFixed(1)
  );

  const evaporationLoss = 0.06 + (lightLux / 50000) * 0.1 + Math.max(0, temperature - 24) * 0.015;
  const irrigationGain = valve.isOpen ? 0.65 : 0;
  const soilMoisture = Number(
    Math.max(20, Math.min(92, prev.soilMoisture + irrigationGain - evaporationLoss)).toFixed(1)
  );

  // Hardcoded safety limit checks
  if (temperature >= safety.emergencyHighTempC && !fan.isOn) {
    forceFanOn = true;
    safetyTriggeredMessage = `Safety override: temperature reached ${temperature}°C (limit ${safety.emergencyHighTempC}°C). Exhaust fan started at 100%.`;
  }

  if (valve.isOpen && soilMoisture >= 85) {
    forceValveOff = true;
    safetyTriggeredMessage = `Safety override: soil moisture reached ${soilMoisture}%. Water valve closed to prevent root saturation.`;
  }

  return {
    reading: {
      timestamp: new Date().toISOString(),
      soilMoisture,
      temperature,
      humidity,
      lightLux,
      waterFlowLpm: valve.isOpen ? 4.2 : 0,
    },
    safetyTriggeredMessage,
    forceFanOn,
    forceValveOff,
  };
}
