import { useState, type FormEvent } from 'react';
import { KeyRound, Radio, ShieldCheck } from 'lucide-react';
import { changeUserPassword } from '../security/authService';
import { sanitizePlainText, validateEndpointUrl } from '../security/validation';
import type { ConnectionSettings, SessionState } from '../types/greenhouse';

interface SettingsAndSecurityPageProps {
  session: SessionState;
  connection: ConnectionSettings;
  onUpdateConnection: (next: ConnectionSettings) => void;
  onLogSecurity: (message: string) => void;
}

export function SettingsAndSecurityPage({
  session,
  connection,
  onUpdateConnection,
  onLogSecurity,
}: SettingsAndSecurityPageProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwStatus, setPwStatus] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const [connDraft, setConnDraft] = useState<ConnectionSettings>(connection);
  const [connStatus, setConnStatus] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  async function handlePasswordChange(e: FormEvent) {
    e.preventDefault();
    setPwStatus(null);
    const res = await changeUserPassword(session.user.id, currentPassword, newPassword);
    if (!res.ok) {
      setPwStatus({ type: 'error', text: res.error });
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setPwStatus({ type: 'success', text: 'Password updated with a fresh PBKDF2-SHA256 salt.' });
    onLogSecurity(`${session.user.name} updated account password.`);
  }

  function handleSaveConnection(e: FormEvent) {
    e.preventDefault();
    setConnStatus(null);

    if (connDraft.sourceMode === 'live-mqtt') {
      if (!validateEndpointUrl(connDraft.mqttBrokerUrl, ['wss:', 'ws:'])) {
        setConnStatus({
          type: 'error',
          text: 'MQTT WebSocket URL must use wss:// (or ws://localhost for local testing).',
        });
        return;
      }
      if (!validateEndpointUrl(connDraft.apiEndpointUrl, ['https:', 'http:'])) {
        setConnStatus({
          type: 'error',
          text: 'Backend API URL must use https:// (or http://localhost for local testing).',
        });
        return;
      }
    }

    const sanitized: ConnectionSettings = {
      ...connDraft,
      esp32NodeId: sanitizePlainText(connDraft.esp32NodeId, 40) || 'esp32-gh-01',
      sessionTimeoutMinutes: Math.min(120, Math.max(5, Number(connDraft.sessionTimeoutMinutes) || 30)),
    };
    onUpdateConnection(sanitized);
    setConnStatus({ type: 'success', text: 'Connection and session settings saved.' });
    onLogSecurity(`Updated telemetry settings (${sanitized.sourceMode}, ${sanitized.sessionTimeoutMinutes}m timeout).`);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Account &amp; Session Security</h3>
            <p className="card-subtitle">
              Signed in as <strong>{session.user.name}</strong> ({session.user.email}) &bull; Role:{' '}
              <strong>{session.user.role === 'owner' ? 'Farm Owner' : 'View-Only Helper'}</strong>
            </p>
          </div>
          <span className="pill pill-green">
            <ShieldCheck size={14} /> Active CSRF &amp; Session Guard
          </span>
        </div>

        <form onSubmit={handlePasswordChange}>
          {pwStatus && (
            <div className={`alert-banner ${pwStatus.type === 'error' ? 'alert-error' : 'alert-success'}`}>
              {pwStatus.text}
            </div>
          )}
          <div className="grid-2">
            <div className="field">
              <label htmlFor="pw-current">Current Password</label>
              <input
                id="pw-current"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="pw-new">New Strong Password</label>
              <input
                id="pw-new"
                type="password"
                autoComplete="new-password"
                placeholder="10+ chars, upper, lower, number, symbol"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary">
            <KeyRound size={16} /> Update Password
          </button>
        </form>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">ESP32 / MQTT &amp; Session Configuration</h3>
            <p className="card-subtitle">
              Switch between simulated greenhouse data and your live TLS MQTT broker + Python AI backend.
            </p>
          </div>
          <span className="pill pill-neutral">
            <Radio size={14} /> {connDraft.sourceMode === 'simulation' ? 'Simulation' : 'Live MQTT'}
          </span>
        </div>

        <form onSubmit={handleSaveConnection}>
          {connStatus && (
            <div className={`alert-banner ${connStatus.type === 'error' ? 'alert-error' : 'alert-success'}`}>
              {connStatus.text}
            </div>
          )}

          <div className="grid-2">
            <div className="field">
              <label htmlFor="conn-mode">Telemetry Source</label>
              <select
                id="conn-mode"
                value={connDraft.sourceMode}
                disabled={session.user.role !== 'owner'}
                onChange={(e) =>
                  setConnDraft({ ...connDraft, sourceMode: e.target.value as ConnectionSettings['sourceMode'] })
                }
              >
                <option value="simulation">Built-in Greenhouse Simulator</option>
                <option value="live-mqtt">Live MQTT / Backend API</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="conn-node">ESP32 Device ID</label>
              <input
                id="conn-node"
                type="text"
                disabled={session.user.role !== 'owner'}
                value={connDraft.esp32NodeId}
                onChange={(e) => setConnDraft({ ...connDraft, esp32NodeId: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="conn-mqtt">MQTT WebSocket Broker (wss://)</label>
              <input
                id="conn-mqtt"
                type="url"
                disabled={session.user.role !== 'owner'}
                value={connDraft.mqttBrokerUrl}
                onChange={(e) => setConnDraft({ ...connDraft, mqttBrokerUrl: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="conn-api">AI Backend API URL (https://)</label>
              <input
                id="conn-api"
                type="url"
                disabled={session.user.role !== 'owner'}
                value={connDraft.apiEndpointUrl}
                onChange={(e) => setConnDraft({ ...connDraft, apiEndpointUrl: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="conn-timeout">Auto Sign-Out Idle Timeout (minutes)</label>
              <select
                id="conn-timeout"
                value={connDraft.sessionTimeoutMinutes}
                onChange={(e) => setConnDraft({ ...connDraft, sessionTimeoutMinutes: Number(e.target.value) })}
              >
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={session.user.role !== 'owner'}>
            Save Connection &amp; Security Settings
          </button>
        </form>
      </section>
    </div>
  );
}
