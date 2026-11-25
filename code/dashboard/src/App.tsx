import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Bot,
  LayoutDashboard,
  Leaf,
  LogOut,
  Power,
  Settings,
  Shield,
  Sliders,
  Sprout,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { ActivityLogPage } from './components/ActivityLogPage';
import { ActuatorCards } from './components/ActuatorCards';
import { AuthScreen } from './components/AuthScreen';
import { ControlsSafetyPage } from './components/ControlsSafetyPage';
import { CropProfilesPage } from './components/CropProfilesPage';
import { SensorCards } from './components/SensorCards';
import { SensorTrendChart } from './components/SensorTrendChart';
import { SettingsAndSecurityPage } from './components/SettingsAndSecurityPage';
import { CROP_PROFILES, DEFAULT_SAFETY_CONFIG } from './data/cropProfiles';
import { getActiveSession, logoutSession, refreshSessionActivity } from './security/authService';
import { evaluateAiDecision, generateInitialHistory, simulateNextReading } from './services/greenhouseEngine';
import type {
  ActivityLogEntry,
  ConnectionSettings,
  CropId,
  ExhaustFanState,
  GrowthStage,
  SafetyConfig,
  SensorReading,
  SessionState,
  WaterValveState,
} from './types/greenhouse';

type PageTab = 'overview' | 'controls' | 'crops' | 'activity' | 'settings';

export function App() {
  const [session, setSession] = useState<SessionState | null>(() => getActiveSession());
  const [expiredNotice, setExpiredNotice] = useState<string | null>(null);
  const [page, setPage] = useState<PageTab>('overview');
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  const [cropId, setCropId] = useState<CropId>('tomato');
  const [stage, setStage] = useState<GrowthStage>('vegetative');
  const [safety, setSafety] = useState<SafetyConfig>(DEFAULT_SAFETY_CONFIG);
  const [sensorOffline, setSensorOffline] = useState(false);

  const [connection, setConnection] = useState<ConnectionSettings>({
    sourceMode: 'simulation',
    mqttBrokerUrl: 'wss://broker.agrieye.example:8884/mqtt',
    apiEndpointUrl: 'https://api.agrieye.example/v1',
    esp32NodeId: 'esp32-gh-01',
    sessionTimeoutMinutes: 30,
  });

  const [history, setHistory] = useState<SensorReading[]>(() => generateInitialHistory());
  const latestReading = history[history.length - 1];

  const [valve, setValve] = useState<WaterValveState>({
    isOpen: false,
    mode: 'auto',
    remainingSeconds: 0,
    maxCycleMinutes: DEFAULT_SAFETY_CONFIG.maxIrrigationMinutes,
    dailyWaterUsedLiters: 18.4,
    lastChangedAt: new Date().toISOString(),
    triggeredBy: 'ai',
  });

  const [fan, setFan] = useState<ExhaustFanState>({
    isOn: false,
    mode: 'auto',
    speedPercent: 0,
    remainingSeconds: 0,
    lastChangedAt: new Date().toISOString(),
    triggeredBy: 'ai',
  });

  const [logs, setLogs] = useState<ActivityLogEntry[]>([
    {
      id: 'log-init-1',
      timestamp: new Date(Date.now() - 45 * 60_000).toISOString(),
      category: 'ai',
      severity: 'info',
      actor: 'AgriEye AI',
      message: 'Morning irrigation completed (8 min, 33.6 L) based on soil moisture & sunlight forecast.',
    },
    {
      id: 'log-init-2',
      timestamp: new Date(Date.now() - 12 * 60_000).toISOString(),
      category: 'security',
      severity: 'info',
      actor: 'System',
      message: 'TLS / CSP security headers and PBKDF2 authentication initialized.',
    },
  ]);

  const [toast, setToast] = useState<string | null>(null);
  const [idleWarningSeconds, setIdleWarningSeconds] = useState<number | null>(null);

  const pushToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(id);
  }, [toast]);

  const appendLog = useCallback(
    (entry: Omit<ActivityLogEntry, 'id' | 'timestamp'>) => {
      setLogs((prev) => [
        {
          ...entry,
          id: `log-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
        },
        ...prev.slice(0, 79),
      ]);
    },
    []
  );

  // Idle session auto-logout & activity listener
  useEffect(() => {
    if (!session) return;

    const bumpActivity = () => {
      const updated = refreshSessionActivity(connection.sessionTimeoutMinutes);
      if (updated) {
        setSession(updated);
        setIdleWarningSeconds(null);
      }
    };

    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown'];
    events.forEach((ev) => window.addEventListener(ev, bumpActivity, { passive: true }));

    const timer = window.setInterval(() => {
      const current = getActiveSession();
      if (!current) {
        setSession(null);
        setExpiredNotice('Your session expired for security. Please sign in again.');
        return;
      }
      const remainingSec = Math.ceil((current.expiresAt - Date.now()) / 1000);
      if (remainingSec <= 60) {
        setIdleWarningSeconds(Math.max(1, remainingSec));
      } else {
        setIdleWarningSeconds(null);
      }
    }, 5000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, bumpActivity));
      window.clearInterval(timer);
    };
  }, [session, connection.sessionTimeoutMinutes]);

  const aiRecommendation = useMemo(
    () => evaluateAiDecision(latestReading, cropId, stage),
    [latestReading, cropId, stage]
  );

  // Live telemetry & AI auto-control simulation loop (every 2s)
  useEffect(() => {
    if (!session || sensorOffline) return;

    const interval = window.setInterval(() => {
      setHistory((prevHistory) => {
        const prev = prevHistory[prevHistory.length - 1];
        const sim = simulateNextReading(prev, valve, fan, safety);

        if (sim.safetyTriggeredMessage) {
          appendLog({
            category: 'safety',
            severity: 'warning',
            actor: 'Safety Guard',
            message: sim.safetyTriggeredMessage,
          });
        }

        if (sim.forceValveOff && valve.isOpen) {
          setValve((v) => ({
            ...v,
            isOpen: false,
            remainingSeconds: 0,
            triggeredBy: 'safety',
            lastChangedAt: new Date().toISOString(),
          }));
        }

        if (sim.forceFanOn && !fan.isOn) {
          setFan((f) => ({
            ...f,
            isOn: true,
            speedPercent: 100,
            triggeredBy: 'safety',
            lastChangedAt: new Date().toISOString(),
          }));
        }

        return [...prevHistory.slice(-47), sim.reading];
      });

      // Countdown timers & water usage counter
      setValve((v) => {
        if (!v.isOpen) return v;
        const nextRem = Math.max(0, v.remainingSeconds - 2);
        const addedLiters = (4.2 / 60) * 2;
        if (nextRem === 0) {
          return {
            ...v,
            isOpen: false,
            remainingSeconds: 0,
            dailyWaterUsedLiters: Number((v.dailyWaterUsedLiters + addedLiters).toFixed(2)),
            lastChangedAt: new Date().toISOString(),
          };
        }
        return {
          ...v,
          remainingSeconds: nextRem,
          dailyWaterUsedLiters: Number((v.dailyWaterUsedLiters + addedLiters).toFixed(2)),
        };
      });
    }, 2000);

    return () => window.clearInterval(interval);
  }, [session, sensorOffline, valve, fan, safety, appendLog]);

  // AI auto-actuation when actuators are in 'auto' mode
  useEffect(() => {
    if (!session || sensorOffline) return;

    if (valve.mode === 'auto' && !valve.isOpen && (aiRecommendation.action === 'irrigate' || aiRecommendation.action === 'irrigate_and_ventilate')) {
      const mins = Math.min(aiRecommendation.suggestedWaterMinutes, safety.maxIrrigationMinutes);
      if (mins > 0) {
        setValve((v) => ({
          ...v,
          isOpen: true,
          remainingSeconds: mins * 60,
          triggeredBy: 'ai',
          lastChangedAt: new Date().toISOString(),
        }));
        appendLog({
          category: 'water',
          severity: 'info',
          actor: 'AgriEye AI',
          message: `Opened 3/4" water valve for ${mins} min (${aiRecommendation.reasoning})`,
        });
      }
    }

    if (fan.mode === 'auto') {
      const shouldRun = aiRecommendation.action === 'ventilate' || aiRecommendation.action === 'irrigate_and_ventilate';
      if (shouldRun && (!fan.isOn || fan.speedPercent !== aiRecommendation.suggestedFanSpeed)) {
        setFan((f) => ({
          ...f,
          isOn: true,
          speedPercent: aiRecommendation.suggestedFanSpeed,
          triggeredBy: 'ai',
          lastChangedAt: new Date().toISOString(),
        }));
        appendLog({
          category: 'fan',
          severity: 'info',
          actor: 'AgriEye AI',
          message: `Started exhaust fan at ${aiRecommendation.suggestedFanSpeed}% to maintain optimal climate.`,
        });
      } else if (!shouldRun && fan.isOn && fan.triggeredBy === 'ai') {
        setFan((f) => ({
          ...f,
          isOn: false,
          speedPercent: 0,
          lastChangedAt: new Date().toISOString(),
        }));
      }
    }
  }, [session, sensorOffline, aiRecommendation, valve.mode, valve.isOpen, fan.mode, fan.isOn, fan.speedPercent, fan.triggeredBy, safety.maxIrrigationMinutes, appendLog]);

  if (!session) {
    return (
      <AuthScreen
        expiredReason={expiredNotice}
        onAuthenticated={(newSession) => {
          setExpiredNotice(null);
          setSession(newSession);
          appendLog({
            category: 'security',
            severity: 'info',
            actor: newSession.user.name,
            message: `Signed in (${newSession.user.role}).`,
          });
        }}
      />
    );
  }

  const canControl = session.user.role === 'owner';

  function handleStartWater(minutes: number) {
    if (!canControl) return;
    const safeMins = Math.min(Math.max(1, minutes), safety.maxIrrigationMinutes);
    setValve((v) => ({
      ...v,
      isOpen: true,
      mode: 'manual',
      remainingSeconds: safeMins * 60,
      triggeredBy: 'farmer',
      lastChangedAt: new Date().toISOString(),
    }));
    appendLog({
      category: 'water',
      severity: 'info',
      actor: session!.user.name,
      message: `Manually opened water valve for ${safeMins} minutes.`,
    });
    pushToast(`Water valve opened for ${safeMins} min`);
  }

  function handleStopWater() {
    if (!canControl) return;
    setValve((v) => ({
      ...v,
      isOpen: false,
      remainingSeconds: 0,
      triggeredBy: 'farmer',
      lastChangedAt: new Date().toISOString(),
    }));
    appendLog({
      category: 'water',
      severity: 'info',
      actor: session!.user.name,
      message: 'Manually closed water valve.',
    });
    pushToast('Water valve closed');
  }

  function handleReturnWaterAuto() {
    if (!canControl) return;
    setValve((v) => ({ ...v, mode: 'auto' }));
    pushToast('Water valve returned to AI Auto mode');
  }

  function handleSetFan(speedPercent: number) {
    if (!canControl) return;
    const isOn = speedPercent > 0;
    setFan((f) => ({
      ...f,
      isOn,
      speedPercent,
      mode: 'manual',
      triggeredBy: 'farmer',
      lastChangedAt: new Date().toISOString(),
    }));
    appendLog({
      category: 'fan',
      severity: 'info',
      actor: session!.user.name,
      message: isOn ? `Manually set exhaust fan to ${speedPercent}%.` : 'Manually turned exhaust fan OFF.',
    });
    pushToast(isOn ? `Exhaust fan set to ${speedPercent}%` : 'Exhaust fan turned off');
  }

  function handleReturnFanAuto() {
    if (!canControl) return;
    setFan((f) => ({ ...f, mode: 'auto' }));
    pushToast('Exhaust fan returned to AI Auto mode');
  }

  function handleEmergencyStopAll() {
    if (!canControl) return;
    setValve((v) => ({ ...v, isOpen: false, mode: 'manual', remainingSeconds: 0, triggeredBy: 'farmer' }));
    setFan((f) => ({ ...f, isOn: false, speedPercent: 0, mode: 'manual', triggeredBy: 'farmer' }));
    appendLog({
      category: 'safety',
      severity: 'critical',
      actor: session!.user.name,
      message: 'Emergency Stop All triggered: water valve closed and exhaust fan stopped.',
    });
    pushToast('Emergency Stop: Water & Fan turned OFF');
  }

  function handleToggleOfflineFailsafe() {
    if (!canControl) return;
    setSensorOffline((prev) => {
      const next = !prev;
      if (next) {
        setValve((v) => ({ ...v, isOpen: false, remainingSeconds: 0, triggeredBy: 'safety' }));
        setFan((f) => ({ ...f, isOn: false, speedPercent: 0, triggeredBy: 'safety' }));
        appendLog({
          category: 'safety',
          severity: 'critical',
          actor: 'Failsafe',
          message: 'Sensor / MQTT link lost. Water valve closed safely to prevent unmonitored irrigation.',
        });
        pushToast('Offline Failsafe active — valve safely closed');
      } else {
        appendLog({
          category: 'safety',
          severity: 'info',
          actor: 'System',
          message: 'ESP32 sensor telemetry restored.',
        });
        pushToast('Sensor connection restored');
      }
      return next;
    });
  }

  function handleSignOut() {
    appendLog({
      category: 'security',
      severity: 'info',
      actor: session!.user.name,
      message: 'Signed out safely.',
    });
    logoutSession();
    setSession(null);
  }

  const navItems: Array<{ id: PageTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'controls', label: 'Controls & Safety', icon: Sliders },
    { id: 'crops', label: 'Crop Profiles', icon: Sprout },
    { id: 'activity', label: 'Activity Log', icon: Activity },
    { id: 'settings', label: 'Security & Settings', icon: Settings },
  ];

  return (
    <div className="app-layout">
      <aside className="sidebar" aria-label="Primary Navigation">
        <div>
          <div className="auth-brand" style={{ marginBottom: 8 }}>
            <div className="brand-mark">
              <Leaf size={21} />
            </div>
            <div>
              <h1>AgriEye</h1>
              <p>{session.user.greenhouseName}</p>
            </div>
          </div>

          <nav className="nav-list">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${page === item.id ? 'active' : ''}`}
                  onClick={() => setPage(item.id)}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="user-chip">
            <div>
              <strong>{session.user.name}</strong>
              <span>{session.user.role === 'owner' ? 'Farm Owner' : 'View-Only Helper'}</span>
            </div>
            <Shield size={16} color="#15803d" />
          </div>
          <button type="button" className="btn btn-outline btn-full btn-sm" onClick={handleSignOut}>
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <div className="topbar-title">
              <h2>{navItems.find((n) => n.id === page)?.label}</h2>
              <p>
                {CROP_PROFILES[cropId].name} &bull; {CROP_PROFILES[cropId].stages[stage].label}
              </p>
            </div>
          </div>

          <div className="topbar-right">
            <span className={`pill ${sensorOffline ? 'pill-red' : 'pill-green'}`}>
              {sensorOffline ? <WifiOff size={14} /> : <Wifi size={14} />}
              {sensorOffline
                ? 'Offline Failsafe'
                : connection.sourceMode === 'simulation'
                  ? 'Live Simulation'
                  : 'MQTT Connected'}
            </span>

            {(valve.isOpen || fan.isOn) && canControl && (
              <button type="button" className="btn btn-danger btn-sm" onClick={handleEmergencyStopAll}>
                <Power size={15} /> Stop All
              </button>
            )}
          </div>
        </header>

        <main className="page-content">
          {idleWarningSeconds !== null && (
            <div className="alert-banner alert-warn" role="alert">
              <span>
                For security, your session will lock in <strong>{idleWarningSeconds}s</strong> due to inactivity.
              </span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ marginLeft: 'auto' }}
                onClick={() => {
                  const updated = refreshSessionActivity(connection.sessionTimeoutMinutes);
                  if (updated) setSession(updated);
                  setIdleWarningSeconds(null);
                }}
              >
                Stay Signed In
              </button>
            </div>
          )}

          {sensorOffline && (
            <div className="alert-banner alert-error" role="alert">
              <span>
                <strong>Sensor Link Offline:</strong> ESP32 node <code>{connection.esp32NodeId}</code> is not reporting.
                Water valve is locked CLOSED in safe fallback mode.
              </span>
            </div>
          )}

          {page === 'overview' && (
            <>
              <section className="card ai-banner" aria-label="AI Greenhouse Advisor">
                <div className="card-header" style={{ marginBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="brand-mark">
                      <Bot size={20} />
                    </div>
                    <div>
                      <h3 className="card-title">{aiRecommendation.headline}</h3>
                      <p className="card-subtitle">{aiRecommendation.reasoning}</p>
                    </div>
                  </div>
                  <span className="pill pill-green">{aiRecommendation.confidence}% Confidence</span>
                </div>

                <div className="ai-metrics">
                  <span>
                    Evapotranspiration Load: <strong>{aiRecommendation.evapotranspirationIndex}</strong>
                  </span>
                  <span>
                    Est. Water Saved vs Fixed Timer: <strong>{aiRecommendation.waterSavedVsThresholdPercent}%</strong>
                  </span>
                  <span>
                    Last Evaluated:{' '}
                    <strong>{new Date(aiRecommendation.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</strong>
                  </span>
                </div>
              </section>

              <ActuatorCards
                valve={valve}
                fan={fan}
                safety={safety}
                canControl={canControl}
                onStartWater={handleStartWater}
                onStopWater={handleStopWater}
                onReturnWaterAuto={handleReturnWaterAuto}
                onSetFan={handleSetFan}
                onReturnFanAuto={handleReturnFanAuto}
              />

              <SensorCards reading={latestReading} cropId={cropId} stage={stage} />

              <SensorTrendChart history={history} />
            </>
          )}

          {page === 'controls' && (
            <ControlsSafetyPage
              valve={valve}
              fan={fan}
              safety={safety}
              sensorOffline={sensorOffline}
              canControl={canControl}
              onStartWater={handleStartWater}
              onStopWater={handleStopWater}
              onReturnWaterAuto={handleReturnWaterAuto}
              onSetFan={handleSetFan}
              onReturnFanAuto={handleReturnFanAuto}
              onSaveSafety={(next) => {
                setSafety(next);
                setValve((v) => ({ ...v, maxCycleMinutes: next.maxIrrigationMinutes }));
                appendLog({
                  category: 'safety',
                  severity: 'info',
                  actor: session.user.name,
                  message: `Updated safety limits (max water ${next.maxIrrigationMinutes}m, emergency fan ${next.emergencyHighTempC}°C).`,
                });
                pushToast('Safety limits updated');
              }}
              onToggleSensorOffline={handleToggleOfflineFailsafe}
            />
          )}

          {page === 'crops' && (
            <CropProfilesPage
              cropId={cropId}
              stage={stage}
              canControl={canControl}
              onChangeCrop={(nextCrop, nextStage) => {
                setCropId(nextCrop);
                setStage(nextStage);
                appendLog({
                  category: 'ai',
                  severity: 'info',
                  actor: session.user.name,
                  message: `Changed crop profile to ${CROP_PROFILES[nextCrop].name} (${CROP_PROFILES[nextCrop].stages[nextStage].label}).`,
                });
                pushToast(`Updated crop: ${CROP_PROFILES[nextCrop].name}`);
              }}
            />
          )}

          {page === 'activity' && <ActivityLogPage logs={logs} />}

          {page === 'settings' && (
            <SettingsAndSecurityPage
              session={session}
              connection={connection}
              onUpdateConnection={(next) => {
                setConnection(next);
                const refreshed = refreshSessionActivity(next.sessionTimeoutMinutes);
                if (refreshed) setSession(refreshed);
                pushToast('Settings saved');
              }}
              onLogSecurity={(message) =>
                appendLog({
                  category: 'security',
                  severity: 'info',
                  actor: session.user.name,
                  message,
                })
              }
            />
          )}
        </main>

        <footer className="footer-bar">
          <span>AgriEye Smart Greenhouse &bull; ESP32 + AI Irrigation &amp; Climate Control</span>
          <div style={{ display: 'flex', gap: 14 }}>
            <button type="button" className="link-btn" onClick={() => setShowPrivacyModal(true)}>
              Security &amp; Privacy Notice
            </button>
            <button type="button" className="link-btn" onClick={handleSignOut}>
              Sign Out
            </button>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="mobile-nav" aria-label="Mobile Navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={page === item.id ? 'active' : ''}
              onClick={() => setPage(item.id)}
            >
              <Icon size={18} />
              <span>{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>

      {showPrivacyModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="privacy-title">
          <div className="modal-card">
            <h3 id="privacy-title" style={{ marginTop: 0 }}>
              Security &amp; Privacy Architecture
            </h3>
            <ul style={{ paddingLeft: 18, color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.65 }}>
              <li>Passwords are salted and hashed with PBKDF2-SHA256 (100,000 iterations) via Web Crypto.</li>
              <li>Session tokens and CSRF tokens stay in ephemeral session storage with automatic idle lock.</li>
              <li>Brute-force protection pauses login for 60 seconds after 5 failed attempts.</li>
              <li>CSP, X-Frame-Options: DENY, Referrer-Policy, and TLS-only MQTT/API validation protect against XSS and clickjacking.</li>
              <li>Hardcoded actuator caps prevent unsafe irrigation cycles or unmonitored valve activation.</li>
            </ul>
            <button type="button" className="btn btn-primary" onClick={() => setShowPrivacyModal(false)}>
              Close
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast-stack" role="status" aria-live="polite">
          <div className="toast">{toast}</div>
        </div>
      )}
    </div>
  );
}

export default App;
