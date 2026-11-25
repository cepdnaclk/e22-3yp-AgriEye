import { describe, expect, it } from 'vitest';
import { loginWithEmailPassword, registerFarmerAccount } from '../authService';
import {
  sanitizePlainText,
  validateEndpointUrl,
  validatePasswordStrength,
  validateSafetyConfig,
} from '../validation';
import { DEFAULT_SAFETY_CONFIG } from '../../data/cropProfiles';
import { evaluateAiDecision } from '../../services/greenhouseEngine';

describe('Security & Validation', () => {
  it('sanitizes control characters and HTML angle brackets', () => {
    expect(sanitizePlainText('  <script>alert(1)</script> House A  ')).toBe('scriptalert(1)/script House A');
  });

  it('enforces strong passwords', () => {
    expect(validatePasswordStrength('weak').valid).toBe(false);
    expect(validatePasswordStrength('Greenhouse!2026').valid).toBe(true);
  });

  it('clamps hazardous safety values and rejects overlapping temp thresholds', () => {
    const validRes = validateSafetyConfig({
      ...DEFAULT_SAFETY_CONFIG,
      maxIrrigationMinutes: 999,
    });
    expect(validRes.valid).toBe(true);
    expect(validRes.sanitized.maxIrrigationMinutes).toBe(30);

    const invalidTemp = validateSafetyConfig({
      ...DEFAULT_SAFETY_CONFIG,
      emergencyLowTempC: 20,
      emergencyHighTempC: 22,
    });
    expect(invalidTemp.valid).toBe(false);
  });

  it('requires TLS for non-local MQTT/API endpoints', () => {
    expect(validateEndpointUrl('wss://broker.agrieye.lk:8884/mqtt', ['wss:', 'ws:'])).toBe(true);
    expect(validateEndpointUrl('ws://broker.agrieye.lk:8083/mqtt', ['wss:', 'ws:'])).toBe(false);
    expect(validateEndpointUrl('ws://localhost:9001', ['wss:', 'ws:'])).toBe(true);
    expect(validateEndpointUrl('javascript:alert(1)', ['https:', 'http:'])).toBe(false);
  });

  it('authenticates demo farmer and blocks invalid password', async () => {
    const good = await loginWithEmailPassword('farmer@agrieye.lk', 'Greenhouse!2026');
    expect(good.ok).toBe(true);
    if (good.ok) {
      expect(good.session.user.role).toBe('owner');
      expect(good.session.csrfToken.length).toBeGreaterThan(10);
    }

    const bad = await loginWithEmailPassword('farmer@agrieye.lk', 'WrongPass!123');
    expect(bad.ok).toBe(false);
  });

  it('registers a new farmer account with PBKDF2 hashing', async () => {
    const res = await registerFarmerAccount({
      name: 'Saman Kumara',
      email: `saman.${Date.now()}@agrieye.lk`,
      password: 'FarmerPass!2026',
      greenhouseName: 'Tunnel B',
    });
    expect(res.ok).toBe(true);
  });
});

describe('AI Decision Engine', () => {
  it('recommends irrigation and ventilation when soil is dry and temperature is high', () => {
    const decision = evaluateAiDecision(
      {
        timestamp: new Date().toISOString(),
        soilMoisture: 45,
        temperature: 32,
        humidity: 60,
        lightLux: 42000,
        waterFlowLpm: 0,
      },
      'tomato',
      'vegetative'
    );
    expect(decision.action).toBe('irrigate_and_ventilate');
    expect(decision.suggestedWaterMinutes).toBeGreaterThan(0);
    expect(decision.suggestedFanSpeed).toBeGreaterThan(0);
  });

  it('reports optimal when sensors are inside crop target band', () => {
    const decision = evaluateAiDecision(
      {
        timestamp: new Date().toISOString(),
        soilMoisture: 65,
        temperature: 24,
        humidity: 66,
        lightLux: 28000,
        waterFlowLpm: 0,
      },
      'tomato',
      'vegetative'
    );
    expect(decision.action).toBe('optimal');
  });
});
