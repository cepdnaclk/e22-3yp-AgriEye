import { useState } from 'react';
import type { SensorReading } from '../types/greenhouse';

interface SensorTrendChartProps {
  history: SensorReading[];
}

type MetricKey = 'soilMoisture' | 'temperature' | 'humidity' | 'lightLux';

const METRICS: Record<
  MetricKey,
  { label: string; unit: string; color: string; fill: string; min: number; max: number }
> = {
  soilMoisture: {
    label: 'Soil Moisture',
    unit: '%',
    color: '#0284c7',
    fill: 'rgba(2, 132, 199, 0.14)',
    min: 30,
    max: 90,
  },
  temperature: {
    label: 'Air Temperature',
    unit: '°C',
    color: '#d97706',
    fill: 'rgba(217, 119, 6, 0.14)',
    min: 14,
    max: 40,
  },
  humidity: {
    label: 'Humidity',
    unit: '%',
    color: '#0f766e',
    fill: 'rgba(15, 118, 110, 0.14)',
    min: 35,
    max: 95,
  },
  lightLux: {
    label: 'Light (BH1750)',
    unit: ' lux',
    color: '#15803d',
    fill: 'rgba(21, 128, 61, 0.14)',
    min: 0,
    max: 55000,
  },
};

export function SensorTrendChart({ history }: SensorTrendChartProps) {
  const [selected, setSelected] = useState<MetricKey>('soilMoisture');
  const meta = METRICS[selected];

  const slice = history.slice(-24);
  const width = 760;
  const height = 210;
  const padX = 36;
  const padY = 20;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const points = slice.map((item, idx) => {
    const val = item[selected];
    const ratioY = Math.min(1, Math.max(0, (val - meta.min) / (meta.max - meta.min)));
    const x = padX + (slice.length > 1 ? (idx / (slice.length - 1)) * plotW : plotW / 2);
    const y = padY + plotH - ratioY * plotH;
    return { x, y, val, timestamp: item.timestamp };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${padY + plotH} L ${points[0].x.toFixed(1)} ${
          padY + plotH
        } Z`
      : '';

  const latest = slice[slice.length - 1];
  const minVal = slice.length ? Math.min(...slice.map((r) => r[selected])) : 0;
  const maxVal = slice.length ? Math.max(...slice.map((r) => r[selected])) : 0;

  return (
    <section className="card" aria-label="24 Hour Sensor History">
      <div className="card-header" style={{ flexWrap: 'wrap' }}>
        <div>
          <h3 className="card-title">24-Hour Greenhouse Trend</h3>
          <p className="card-subtitle">
            {meta.label}: now{' '}
            <strong>
              {latest ? (selected === 'lightLux' ? Math.round(latest[selected]).toLocaleString() : latest[selected].toFixed(1)) : '--'}
              {meta.unit}
            </strong>{' '}
            (range {selected === 'lightLux' ? Math.round(minVal).toLocaleString() : minVal.toFixed(1)}–
            {selected === 'lightLux' ? Math.round(maxVal).toLocaleString() : maxVal.toFixed(1)}
            {meta.unit})
          </p>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }} role="group" aria-label="Select sensor chart">
          {(Object.keys(METRICS) as MetricKey[]).map((key) => (
            <button
              key={key}
              type="button"
              className={`btn btn-sm ${selected === key ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setSelected(key)}
            >
              {METRICS[key].label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: '100%', minWidth: 460, height: 'auto', display: 'block' }}
          role="img"
          aria-label={`${meta.label} trend chart`}
        >
          {[0, 0.5, 1].map((frac) => {
            const y = padY + plotH - frac * plotH;
            const labelVal = Math.round(meta.min + frac * (meta.max - meta.min));
            return (
              <g key={frac}>
                <line x1={padX} y1={y} x2={width - padX} y2={y} stroke="#e5ece2" strokeDasharray="4 4" />
                <text x={padX - 6} y={y + 4} textAnchor="end" fontSize="11" fill="#6e7f72">
                  {selected === 'lightLux' ? `${Math.round(labelVal / 1000)}k` : labelVal}
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill={meta.fill} />}
          {linePath && <path d={linePath} fill="none" stroke={meta.color} strokeWidth="2.5" strokeLinecap="round" />}

          {points.length > 0 && (
            <circle
              cx={points[points.length - 1].x}
              cy={points[points.length - 1].y}
              r="5"
              fill={meta.color}
              stroke="#ffffff"
              strokeWidth="2"
            />
          )}

          {points
            .filter((_, idx) => idx === 0 || idx === Math.floor(points.length / 2) || idx === points.length - 1)
            .map((p) => (
              <text key={p.timestamp} x={p.x} y={height - 4} textAnchor="middle" fontSize="11" fill="#6e7f72">
                {new Date(p.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </text>
            ))}
        </svg>
      </div>
    </section>
  );
}
