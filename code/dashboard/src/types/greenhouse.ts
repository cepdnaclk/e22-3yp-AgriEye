export type UserRole = 'owner' | 'viewer';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  greenhouseName: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

export interface SessionState {
  user: Omit<UserAccount, 'passwordHash' | 'salt'>;
  token: string;
  csrfToken: string;
  expiresAt: number;
  lastActivityAt: number;
}

export type ControlMode = 'ai-auto' | 'manual' | 'failsafe';

export type ActuatorTrigger = 'ai' | 'farmer' | 'safety' | 'schedule';

export interface SensorReading {
  timestamp: string;
  soilMoisture: number; // % (capacitive sensor)
  temperature: number; // °C (DHT22)
  humidity: number; // % (DHT22)
  lightLux: number; // lux (BH1750)
  waterFlowLpm: number; // L/min when valve open
}

export interface WaterValveState {
  isOpen: boolean;
  mode: 'auto' | 'manual';
  remainingSeconds: number; // countdown if timed manual run or AI cycle
  maxCycleMinutes: number; // safety limit
  dailyWaterUsedLiters: number;
  lastChangedAt: string;
  triggeredBy: ActuatorTrigger;
}

export interface ExhaustFanState {
  isOn: boolean;
  mode: 'auto' | 'manual';
  speedPercent: number; // 0, 50, 75, 100
  remainingSeconds: number;
  lastChangedAt: string;
  triggeredBy: ActuatorTrigger;
}

export interface SafetyConfig {
  maxIrrigationMinutes: number; // hard cap per cycle (1 - 30 min)
  minIrrigationCooldownMinutes: number; // prevent overwatering
  emergencyHighTempC: number; // auto-fan override threshold (30 - 45 °C)
  emergencyLowTempC: number; // close fan if too cold (5 - 18 °C)
  sensorTimeoutSeconds: number; // fallback trigger if ESP32 silent
  manualOverrideAutoRevertMinutes: number; // auto return to AI mode
}

export type CropId = 'tomato' | 'pepper' | 'lettuce' | 'cucumber';
export type GrowthStage = 'seedling' | 'vegetative' | 'flowering' | 'fruiting';

export interface TargetRange {
  min: number;
  max: number;
}

export interface CropProfile {
  id: CropId;
  name: string;
  stages: Record<
    GrowthStage,
    {
      label: string;
      soilMoisture: TargetRange;
      temperature: TargetRange;
      humidity: TargetRange;
      lightLux: TargetRange;
    }
  >;
}

export interface AiRecommendation {
  action: 'irrigate' | 'ventilate' | 'irrigate_and_ventilate' | 'optimal';
  headline: string;
  reasoning: string;
  confidence: number; // 0-100
  suggestedWaterMinutes: number;
  suggestedFanSpeed: number;
  evapotranspirationIndex: 'Low' | 'Moderate' | 'High';
  waterSavedVsThresholdPercent: number;
  updatedAt: string;
}

export type AlertSeverity = 'info' | 'warning' | 'critical';

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  category: 'water' | 'fan' | 'ai' | 'safety' | 'security';
  severity: AlertSeverity;
  actor: string;
  message: string;
}

export interface ConnectionSettings {
  sourceMode: 'simulation' | 'live-mqtt';
  mqttBrokerUrl: string;
  apiEndpointUrl: string;
  esp32NodeId: string;
  sessionTimeoutMinutes: number;
}
