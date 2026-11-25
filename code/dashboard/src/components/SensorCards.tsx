import { Droplet, Sun, Thermometer, Wind } from 'lucide-react';
import { CROP_PROFILES } from '../data/cropProfiles';
import type { CropId, GrowthStage, SensorReading, TargetRange } from '../types/greenhouse';

interface SensorCardsProps {
  reading: SensorReading;
  cropId: CropId;
  stage: GrowthStage;
}

function getStatus(value: number, range: TargetRange): { label: string; pillClass: string; barColor: string } {
  if (value < range.min) {
    return { label: 'Low', pillClass: 'pill-amber', barColor: '#d97706' };
  }
  if (value > range.max) {
    return { label: 'High', pillClass: 'pill-red', barColor: '#dc2626' };
  }
  return { label: 'Optimal', pillClass: 'pill-green', barColor: '#15803d' };
}

export function SensorCards({ reading, cropId, stage }: SensorCardsProps) {
  const targets = CROP_PROFILES[cropId].stages[stage];

  const cards = [
    {
      id: 'soil',
      title: 'Soil Moisture',
      sensor: 'Capacitive Probe',
      value: `${reading.soilMoisture.toFixed(1)}%`,
      target: `${targets.soilMoisture.min}–${targets.soilMoisture.max}%`,
      percent: Math.min(100, Math.max(5, reading.soilMoisture)),
      status: getStatus(reading.soilMoisture, targets.soilMoisture),
      icon: <Droplet size={18} color="#0284c7" />,
    },
    {
      id: 'temp',
      title: 'Air Temperature',
      sensor: 'DHT22 Sensor',
      value: `${reading.temperature.toFixed(1)}°C`,
      target: `${targets.temperature.min}–${targets.temperature.max}°C`,
      percent: Math.min(100, Math.max(5, ((reading.temperature - 10) / 35) * 100)),
      status: getStatus(reading.temperature, targets.temperature),
      icon: <Thermometer size={18} color="#d97706" />,
    },
    {
      id: 'humidity',
      title: 'Relative Humidity',
      sensor: 'DHT22 Sensor',
      value: `${reading.humidity.toFixed(0)}%`,
      target: `${targets.humidity.min}–${targets.humidity.max}%`,
      percent: Math.min(100, Math.max(5, reading.humidity)),
      status: getStatus(reading.humidity, targets.humidity),
      icon: <Wind size={18} color="#0f766e" />,
    },
    {
      id: 'light',
      title: 'Light Intensity',
      sensor: 'BH1750 Lux',
      value: `${Math.round(reading.lightLux).toLocaleString()} lx`,
      target: `${(targets.lightLux.min / 1000).toFixed(0)}k–${(targets.lightLux.max / 1000).toFixed(0)}k lx`,
      percent: Math.min(100, Math.max(5, (reading.lightLux / 55000) * 100)),
      status: getStatus(reading.lightLux, targets.lightLux),
      icon: <Sun size={18} color="#15803d" />,
    },
  ];

  return (
    <section className="grid-4" aria-label="Live Greenhouse Sensors">
      {cards.map((item) => (
        <article className="card" key={item.id}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 600, fontSize: '0.9rem' }}>
              {item.icon}
              {item.title}
            </span>
            <span className={`pill ${item.status.pillClass}`}>{item.status.label}</span>
          </div>

          <div className="sensor-value">{item.value}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Target: {item.target} &bull; {item.sensor}
          </div>

          <div className="sensor-range-bar" aria-hidden="true">
            <div
              className="sensor-range-fill"
              style={{ width: `${item.percent}%`, background: item.status.barColor }}
            />
          </div>
        </article>
      ))}
    </section>
  );
}
