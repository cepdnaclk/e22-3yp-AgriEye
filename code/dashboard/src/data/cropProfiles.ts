import type { CropId, CropProfile, SafetyConfig } from '../types/greenhouse';

export const CROP_PROFILES: Record<CropId, CropProfile> = {
  tomato: {
    id: 'tomato',
    name: 'Tomato',
    stages: {
      seedling: {
        label: 'Seedling (Weeks 1–3)',
        soilMoisture: { min: 65, max: 78 },
        temperature: { min: 21, max: 26 },
        humidity: { min: 65, max: 78 },
        lightLux: { min: 15000, max: 32000 },
      },
      vegetative: {
        label: 'Vegetative Growth',
        soilMoisture: { min: 58, max: 72 },
        temperature: { min: 22, max: 28 },
        humidity: { min: 60, max: 75 },
        lightLux: { min: 22000, max: 45000 },
      },
      flowering: {
        label: 'Flowering',
        soilMoisture: { min: 55, max: 68 },
        temperature: { min: 20, max: 27 },
        humidity: { min: 55, max: 70 },
        lightLux: { min: 25000, max: 50000 },
      },
      fruiting: {
        label: 'Fruiting & Ripening',
        soilMoisture: { min: 52, max: 66 },
        temperature: { min: 21, max: 28 },
        humidity: { min: 55, max: 68 },
        lightLux: { min: 28000, max: 52000 },
      },
    },
  },
  pepper: {
    id: 'pepper',
    name: 'Bell Pepper',
    stages: {
      seedling: {
        label: 'Seedling (Weeks 1–3)',
        soilMoisture: { min: 62, max: 75 },
        temperature: { min: 22, max: 27 },
        humidity: { min: 65, max: 78 },
        lightLux: { min: 14000, max: 30000 },
      },
      vegetative: {
        label: 'Vegetative Growth',
        soilMoisture: { min: 58, max: 70 },
        temperature: { min: 22, max: 29 },
        humidity: { min: 60, max: 74 },
        lightLux: { min: 20000, max: 42000 },
      },
      flowering: {
        label: 'Flowering',
        soilMoisture: { min: 55, max: 68 },
        temperature: { min: 21, max: 27 },
        humidity: { min: 58, max: 70 },
        lightLux: { min: 22000, max: 45000 },
      },
      fruiting: {
        label: 'Fruiting',
        soilMoisture: { min: 55, max: 68 },
        temperature: { min: 21, max: 28 },
        humidity: { min: 55, max: 68 },
        lightLux: { min: 24000, max: 48000 },
      },
    },
  },
  lettuce: {
    id: 'lettuce',
    name: 'Leaf Lettuce',
    stages: {
      seedling: {
        label: 'Seedling',
        soilMoisture: { min: 68, max: 82 },
        temperature: { min: 16, max: 22 },
        humidity: { min: 65, max: 80 },
        lightLux: { min: 12000, max: 24000 },
      },
      vegetative: {
        label: 'Leaf Development',
        soilMoisture: { min: 64, max: 78 },
        temperature: { min: 15, max: 22 },
        humidity: { min: 60, max: 75 },
        lightLux: { min: 15000, max: 30000 },
      },
      flowering: {
        label: 'Head Formation',
        soilMoisture: { min: 62, max: 76 },
        temperature: { min: 14, max: 21 },
        humidity: { min: 58, max: 72 },
        lightLux: { min: 16000, max: 32000 },
      },
      fruiting: {
        label: 'Harvest Ready',
        soilMoisture: { min: 58, max: 72 },
        temperature: { min: 14, max: 21 },
        humidity: { min: 55, max: 70 },
        lightLux: { min: 15000, max: 30000 },
      },
    },
  },
  cucumber: {
    id: 'cucumber',
    name: 'Cucumber',
    stages: {
      seedling: {
        label: 'Seedling',
        soilMoisture: { min: 66, max: 80 },
        temperature: { min: 22, max: 28 },
        humidity: { min: 70, max: 82 },
        lightLux: { min: 15000, max: 30000 },
      },
      vegetative: {
        label: 'Vine Growth',
        soilMoisture: { min: 62, max: 76 },
        temperature: { min: 22, max: 29 },
        humidity: { min: 65, max: 78 },
        lightLux: { min: 22000, max: 44000 },
      },
      flowering: {
        label: 'Flowering',
        soilMoisture: { min: 60, max: 74 },
        temperature: { min: 21, max: 28 },
        humidity: { min: 62, max: 75 },
        lightLux: { min: 24000, max: 46000 },
      },
      fruiting: {
        label: 'Fruiting',
        soilMoisture: { min: 60, max: 75 },
        temperature: { min: 22, max: 28 },
        humidity: { min: 62, max: 74 },
        lightLux: { min: 24000, max: 48000 },
      },
    },
  },
};

export const DEFAULT_SAFETY_CONFIG: SafetyConfig = {
  maxIrrigationMinutes: 15,
  minIrrigationCooldownMinutes: 30,
  emergencyHighTempC: 35,
  emergencyLowTempC: 14,
  sensorTimeoutSeconds: 60,
  manualOverrideAutoRevertMinutes: 30,
};
