import { Sprout } from 'lucide-react';
import { CROP_PROFILES } from '../data/cropProfiles';
import type { CropId, GrowthStage } from '../types/greenhouse';

interface CropProfilesPageProps {
  cropId: CropId;
  stage: GrowthStage;
  canControl: boolean;
  onChangeCrop: (cropId: CropId, stage: GrowthStage) => void;
}

export function CropProfilesPage({ cropId, stage, canControl, onChangeCrop }: CropProfilesPageProps) {
  const activeCrop = CROP_PROFILES[cropId];
  const stageData = activeCrop.stages[stage];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Crop &amp; Growth Stage</h3>
            <p className="card-subtitle">
              The AI model automatically adjusts moisture, temperature, and humidity targets to match your crop stage.
            </p>
          </div>
          <span className="pill pill-green">
            <Sprout size={14} /> {activeCrop.name}
          </span>
        </div>

        <div className="grid-2">
          <div className="field">
            <label htmlFor="crop-select">Select Crop</label>
            <select
              id="crop-select"
              value={cropId}
              disabled={!canControl}
              onChange={(e) => onChangeCrop(e.target.value as CropId, stage)}
            >
              {(Object.keys(CROP_PROFILES) as CropId[]).map((id) => (
                <option key={id} value={id}>
                  {CROP_PROFILES[id].name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="stage-select">Growth Stage</label>
            <select
              id="stage-select"
              value={stage}
              disabled={!canControl}
              onChange={(e) => onChangeCrop(cropId, e.target.value as GrowthStage)}
            >
              {(Object.keys(activeCrop.stages) as GrowthStage[]).map((st) => (
                <option key={st} value={st}>
                  {activeCrop.stages[st].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid-4" style={{ marginTop: 10 }}>
          <div className="card" style={{ boxShadow: 'none', background: 'var(--bg-canvas)' }}>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Soil Moisture Target</div>
            <div style={{ fontSize: '1.3rem', fontWeight: 700, marginTop: 4 }}>
              {stageData.soilMoisture.min}% – {stageData.soilMoisture.max}%
            </div>
          </div>
          <div className="card" style={{ boxShadow: 'none', background: 'var(--bg-canvas)' }}>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Air Temperature Target</div>
            <div style={{ fontSize: '1.3rem', fontWeight: 700, marginTop: 4 }}>
              {stageData.temperature.min}°C – {stageData.temperature.max}°C
            </div>
          </div>
          <div className="card" style={{ boxShadow: 'none', background: 'var(--bg-canvas)' }}>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Humidity Target</div>
            <div style={{ fontSize: '1.3rem', fontWeight: 700, marginTop: 4 }}>
              {stageData.humidity.min}% – {stageData.humidity.max}%
            </div>
          </div>
          <div className="card" style={{ boxShadow: 'none', background: 'var(--bg-canvas)' }}>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Light Target</div>
            <div style={{ fontSize: '1.3rem', fontWeight: 700, marginTop: 4 }}>
              {(stageData.lightLux.min / 1000).toFixed(0)}k – {(stageData.lightLux.max / 1000).toFixed(0)}k lx
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
