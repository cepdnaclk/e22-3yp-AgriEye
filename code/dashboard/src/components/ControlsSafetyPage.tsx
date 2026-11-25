import { useState, type FormEvent } from 'react';
import { ShieldCheck, WifiOff, Wifi } from 'lucide-react';
import { validateSafetyConfig } from '../security/validation';
import type { ExhaustFanState, SafetyConfig, WaterValveState } from '../types/greenhouse';
import { ActuatorCards } from './ActuatorCards';

interface ControlsSafetyPageProps {
  valve: WaterValveState;
  fan: ExhaustFanState;
  safety: SafetyConfig;
  sensorOffline: boolean;
  canControl: boolean;
  onStartWater: (minutes: number) => void;
  onStopWater: () => void;
  onReturnWaterAuto: () => void;
  onSetFan: (speedPercent: number) => void;
  onReturnFanAuto: () => void;
  onSaveSafety: (next: SafetyConfig) => void;
  onToggleSensorOffline: () => void;
}

export function ControlsSafetyPage({
  valve,
  fan,
  safety,
  sensorOffline,
  canControl,
  onStartWater,
  onStopWater,
  onReturnWaterAuto,
  onSetFan,
  onReturnFanAuto,
  onSaveSafety,
  onToggleSensorOffline,
}: ControlsSafetyPageProps) {
  const [draft, setDraft] = useState<SafetyConfig>(safety);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  function handleSave(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
    const res = validateSafetyConfig(draft);
    if (!res.valid) {
      setError(res.error ?? 'Invalid safety values.');
      return;
    }
    setDraft(res.sanitized);
    onSaveSafety(res.sanitized);
    setSavedMsg('Safety limits verified and updated.');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <ActuatorCards
        valve={valve}
        fan={fan}
        safety={safety}
        canControl={canControl}
        onStartWater={onStartWater}
        onStopWater={onStopWater}
        onReturnWaterAuto={onReturnWaterAuto}
        onSetFan={onSetFan}
        onReturnFanAuto={onReturnFanAuto}
      />

      <section className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Hardcoded Safety Limits &amp; Failsafe</h3>
            <p className="card-subtitle">
              Protects crops against overwatering, overheating, or ESP32/MQTT disconnection.
            </p>
          </div>
          <button
            type="button"
            className={`btn btn-sm ${sensorOffline ? 'btn-primary' : 'btn-outline'}`}
            disabled={!canControl}
            onClick={onToggleSensorOffline}
          >
            {sensorOffline ? <Wifi size={15} /> : <WifiOff size={15} />}
            {sensorOffline ? 'Restore Sensor Link' : 'Test Offline Failsafe'}
          </button>
        </div>

        {error && <div className="alert-banner alert-error">{error}</div>}
        {savedMsg && <div className="alert-banner alert-success">{savedMsg}</div>}

        <form onSubmit={handleSave}>
          <div className="grid-2">
            <div className="field">
              <label htmlFor="safe-max-water">Max Watering Cycle (1–30 min)</label>
              <input
                id="safe-max-water"
                type="number"
                min={1}
                max={30}
                disabled={!canControl}
                value={draft.maxIrrigationMinutes}
                onChange={(e) => setDraft({ ...draft, maxIrrigationMinutes: Number(e.target.value) })}
              />
            </div>

            <div className="field">
              <label htmlFor="safe-cooldown">Min Cooldown Between Cycles (5–180 min)</label>
              <input
                id="safe-cooldown"
                type="number"
                min={5}
                max={180}
                disabled={!canControl}
                value={draft.minIrrigationCooldownMinutes}
                onChange={(e) => setDraft({ ...draft, minIrrigationCooldownMinutes: Number(e.target.value) })}
              />
            </div>

            <div className="field">
              <label htmlFor="safe-high-temp">Emergency High Temp Fan Trigger (28–45&deg;C)</label>
              <input
                id="safe-high-temp"
                type="number"
                min={28}
                max={45}
                disabled={!canControl}
                value={draft.emergencyHighTempC}
                onChange={(e) => setDraft({ ...draft, emergencyHighTempC: Number(e.target.value) })}
              />
            </div>

            <div className="field">
              <label htmlFor="safe-low-temp">Emergency Low Temp Fan Cutoff (5–20&deg;C)</label>
              <input
                id="safe-low-temp"
                type="number"
                min={5}
                max={20}
                disabled={!canControl}
                value={draft.emergencyLowTempC}
                onChange={(e) => setDraft({ ...draft, emergencyLowTempC: Number(e.target.value) })}
              />
            </div>

            <div className="field">
              <label htmlFor="safe-timeout">Sensor Offline Timeout (15–300 sec)</label>
              <input
                id="safe-timeout"
                type="number"
                min={15}
                max={300}
                disabled={!canControl}
                value={draft.sensorTimeoutSeconds}
                onChange={(e) => setDraft({ ...draft, sensorTimeoutSeconds: Number(e.target.value) })}
              />
            </div>

            <div className="field">
              <label htmlFor="safe-revert">Auto-Return Manual Override to AI (5–120 min)</label>
              <input
                id="safe-revert"
                type="number"
                min={5}
                max={120}
                disabled={!canControl}
                value={draft.manualOverrideAutoRevertMinutes}
                onChange={(e) => setDraft({ ...draft, manualOverrideAutoRevertMinutes: Number(e.target.value) })}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={!canControl}>
            <ShieldCheck size={16} /> Save Safety Rules
          </button>
        </form>
      </section>
    </div>
  );
}
