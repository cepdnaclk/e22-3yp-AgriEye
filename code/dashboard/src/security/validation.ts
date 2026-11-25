import type { SafetyConfig } from '../types/greenhouse';

/**
 * Strips control characters and HTML angle brackets to prevent injection in stored labels.
 */
export function sanitizePlainText(input: string, maxLength = 80): string {
  return input
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function isValidEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalized) && normalized.length <= 120;
}

export interface PasswordValidationResult {
  valid: boolean;
  errors: string[];
}

export function validatePasswordStrength(password: string): PasswordValidationResult {
  const errors: string[] = [];
  if (password.length < 10) errors.push('Use at least 10 characters.');
  if (!/[A-Z]/.test(password)) errors.push('Include at least one uppercase letter.');
  if (!/[a-z]/.test(password)) errors.push('Include at least one lowercase letter.');
  if (!/[0-9]/.test(password)) errors.push('Include at least one number.');
  if (!/[^A-Za-z0-9]/.test(password)) errors.push('Include at least one symbol (e.g. !@#$).');
  return { valid: errors.length === 0, errors };
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Validates safety bounds so neither user error nor tampered inputs can set hazardous actuator limits.
 */
export function validateSafetyConfig(config: SafetyConfig): { valid: boolean; error?: string; sanitized: SafetyConfig } {
  const sanitized: SafetyConfig = {
    maxIrrigationMinutes: Math.round(clampNumber(config.maxIrrigationMinutes, 1, 30)),
    minIrrigationCooldownMinutes: Math.round(clampNumber(config.minIrrigationCooldownMinutes, 5, 180)),
    emergencyHighTempC: Math.round(clampNumber(config.emergencyHighTempC, 28, 45)),
    emergencyLowTempC: Math.round(clampNumber(config.emergencyLowTempC, 5, 20)),
    sensorTimeoutSeconds: Math.round(clampNumber(config.sensorTimeoutSeconds, 15, 300)),
    manualOverrideAutoRevertMinutes: Math.round(clampNumber(config.manualOverrideAutoRevertMinutes, 5, 120)),
  };

  if (
    !Number.isFinite(config.emergencyLowTempC) ||
    !Number.isFinite(config.emergencyHighTempC) ||
    config.emergencyLowTempC >= config.emergencyHighTempC - 5
  ) {
    return {
      valid: false,
      error: 'Emergency high temperature must be at least 5°C above emergency low temperature.',
      sanitized,
    };
  }

  return { valid: true, sanitized };
}

/**
 * Validates external MQTT / API URLs to allow only secure transports (wss/https) or local dev hosts.
 */
export function validateEndpointUrl(rawUrl: string, expectedProtocols: Array<'wss:' | 'https:' | 'ws:' | 'http:'>): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (!expectedProtocols.includes(parsed.protocol as 'wss:' | 'https:' | 'ws:' | 'http:')) {
      return false;
    }
    const isLocalHost = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    if (!isLocalHost && (parsed.protocol === 'ws:' || parsed.protocol === 'http:')) {
      return false; // Require TLS for non-local connections
    }
    return true;
  } catch {
    return false;
  }
}
