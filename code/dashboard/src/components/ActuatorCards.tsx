import { Droplets, Fan, Power, RotateCcw, ShieldAlert } from 'lucide-react';
import type { ExhaustFanState, SafetyConfig, WaterValveState } from '../types/greenhouse';

interface ActuatorCardsProps {
  valve: WaterValveState;
  fan: ExhaustFanState;
  safety: SafetyConfig;
  canControl: boolean;
  onStartWater: (minutes: number) => void;
  onStopWater: () => void;
  onReturnWaterAuto: () => void;
  onSetFan: (speedPercent: number) => void;
  onReturnFanAuto: () => void;
}

function formatCountdown(seconds: number): string {
  if (seconds <= 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function ActuatorCards({
  valve,
  fan,
  safety,
  canControl,
  onStartWater,
  onStopWater,
  onReturnWaterAuto,
  onSetFan,
  onReturnFanAuto,
}: ActuatorCardsProps) {
  return (
    <section className="grid-2" aria-label="Water and Fan Controls">
      {/* Water Valve Control */}
      <article className="card" style={{ borderColor: valve.isOpen ? '#7dd3fc' : undefined }}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              className="brand-mark"
              style={{
                background: valve.isOpen ? 'var(--water-blue)' : 'var(--water-blue-soft)',
                color: valve.isOpen ? '#ffffff' : 'var(--water-blue)',
              }}
            >
              <Droplets size={20} />
            </div>
            <div>
              <h3 className="card-title">Water Valve (Irrigation)</h3>
              <p className="card-subtitle">3/4&quot; Solenoid Valve &bull; Used today: {valve.dailyWaterUsedLiters.toFixed(1)} L</p>
            </div>
          </div>

          <span className={`pill ${valve.isOpen ? 'pill-blue' : 'pill-neutral'}`}>
            {valve.isOpen ? `OPEN (${formatCountdown(valve.remainingSeconds)})` : 'CLOSED'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <span className={`pill ${valve.mode === 'auto' ? 'pill-green' : 'pill-amber'}`}>
            {valve.mode === 'auto' ? 'AI Auto Mode' : 'Manual Override'}
          </span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Safety cap: max {safety.maxIrrigationMinutes} min/cycle
          </span>
        </div>

        <div className="actuator-controls">
          <button
            type="button"
            className="btn btn-water"
            disabled={!canControl || valve.isOpen}
            onClick={() => onStartWater(5)}
          >
            <Droplets size={16} /> Water 5 min
          </button>
          <button
            type="button"
            className="btn btn-outline"
            disabled={!canControl || valve.isOpen}
            onClick={() => onStartWater(Math.min(10, safety.maxIrrigationMinutes))}
          >
            Water {Math.min(10, safety.maxIrrigationMinutes)} min
          </button>
          {valve.isOpen && (
            <button type="button" className="btn btn-danger" disabled={!canControl} onClick={onStopWater}>
              <Power size={16} /> Stop Water
            </button>
          )}
          {valve.mode === 'manual' && (
            <button type="button" className="btn btn-ghost" disabled={!canControl} onClick={onReturnWaterAuto}>
              <RotateCcw size={15} /> Back to AI Auto
            </button>
          )}
        </div>

        {!canControl && (
          <p style={{ margin: '12px 0 0', fontSize: '0.8rem', color: 'var(--warn-amber)', display: 'flex', gap: 6 }}>
            <ShieldAlert size={15} /> View-only helper account cannot operate the water valve.
          </p>
        )}
      </article>

      {/* Exhaust Fan Control */}
      <article className="card" style={{ borderColor: fan.isOn ? '#5eead4' : undefined }}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              className="brand-mark"
              style={{
                background: fan.isOn ? 'var(--fan-teal)' : 'var(--fan-teal-soft)',
                color: fan.isOn ? '#ffffff' : 'var(--fan-teal)',
              }}
            >
              <Fan size={20} />
            </div>
            <div>
              <h3 className="card-title">Exhaust Fan (Cooling &amp; Air)</h3>
              <p className="card-subtitle">AC Ventilation Fan &bull; Last trigger: {fan.triggeredBy.toUpperCase()}</p>
            </div>
          </div>

          <span className={`pill ${fan.isOn ? 'pill-teal' : 'pill-neutral'}`}>
            {fan.isOn ? `RUNNING ${fan.speedPercent}%` : 'OFF'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <span className={`pill ${fan.mode === 'auto' ? 'pill-green' : 'pill-amber'}`}>
            {fan.mode === 'auto' ? 'AI Auto Mode' : 'Manual Override'}
          </span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Auto-cooling limit: {safety.emergencyHighTempC}&deg;C
          </span>
        </div>

        <div className="actuator-controls">
          <button
            type="button"
            className={`btn ${!fan.isOn ? 'btn-outline' : 'btn-danger'}`}
            disabled={!canControl || !fan.isOn}
            onClick={() => onSetFan(0)}
          >
            <Power size={16} /> Fan Off
          </button>
          {[50, 75, 100].map((speed) => (
            <button
              key={speed}
              type="button"
              className={`btn ${fan.isOn && fan.speedPercent === speed ? 'btn-fan' : 'btn-outline'}`}
              disabled={!canControl}
              onClick={() => onSetFan(speed)}
            >
              {speed}%
            </button>
          ))}
          {fan.mode === 'manual' && (
            <button type="button" className="btn btn-ghost" disabled={!canControl} onClick={onReturnFanAuto}>
              <RotateCcw size={15} /> Back to AI Auto
            </button>
          )}
        </div>

        {!canControl && (
          <p style={{ margin: '12px 0 0', fontSize: '0.8rem', color: 'var(--warn-amber)', display: 'flex', gap: 6 }}>
            <ShieldAlert size={15} /> View-only helper account cannot operate the exhaust fan.
          </p>
        )}
      </article>
    </section>
  );
}
