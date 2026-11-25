import { useState } from 'react';
import type { ActivityLogEntry } from '../types/greenhouse';

interface ActivityLogPageProps {
  logs: ActivityLogEntry[];
}

export function ActivityLogPage({ logs }: ActivityLogPageProps) {
  const [filter, setFilter] = useState<'all' | ActivityLogEntry['category']>('all');

  const filtered = filter === 'all' ? logs : logs.filter((entry) => entry.category === filter);

  return (
    <section className="card" aria-label="Greenhouse Activity and Security Log">
      <div className="card-header" style={{ flexWrap: 'wrap' }}>
        <div>
          <h3 className="card-title">Activity &amp; Security Audit Log</h3>
          <p className="card-subtitle">Tracks AI actions, manual farmer overrides, safety failsafes, and sign-in events.</p>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {(['all', 'water', 'fan', 'ai', 'safety', 'security'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              className={`btn btn-sm ${filter === cat ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setFilter(cat)}
            >
              {cat === 'all' ? 'All' : cat.charAt(0).toUpperCase() + cat.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="log-list">
        {filtered.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No events recorded in this category yet.</p>
        ) : (
          filtered.map((entry) => (
            <div className="log-row" key={entry.id}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span
                    className={`pill ${
                      entry.severity === 'critical'
                        ? 'pill-red'
                        : entry.severity === 'warning'
                          ? 'pill-amber'
                          : 'pill-green'
                    }`}
                  >
                    {entry.category.toUpperCase()}
                  </span>
                  <strong>{entry.actor}</strong>
                </div>
                <div>{entry.message}</div>
              </div>
              <time dateTime={entry.timestamp} style={{ fontSize: '0.78rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </time>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
