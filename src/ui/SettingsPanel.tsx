import type { Settings } from "./settings";

type Props = {
  settings: Settings;
  room?: string;
  host?: boolean;
  onChange: (settings: Settings) => void;
  onClose: () => void;
  onLeave?: () => void;
};

export function SettingsPanel({ settings, room, host, onChange, onClose, onLeave }: Props) {
  const toggle = (key: keyof Settings) => onChange({ ...settings, [key]: !settings[key] });
  return (
    <div className="overlay">
      <div className="panel">
        <div className="panel-head">
          <div>
            <h2>SETTINGS</h2>
            <p className="mono">
              {room ? `ROOM ${room}` : "TABLETOP"}
              {host ? " · HOST" : ""}
            </p>
          </div>
          <button className="icon-btn boxed" type="button" aria-label="Close settings" onClick={onClose}>
            ×
          </button>
        </div>
        {(
          [
            ["sound", "Sound Effects", "Card snaps, shuffles, and fuse audio"],
            ["ambience", "Tabletop Ambience", "Low-key background room tone"],
            ["reducedMotion", "Reduced Motion", "Soften card movement and table animations"],
          ] as const
        ).map(([key, title, copy]) => (
          <div className="settings-row" key={key}>
            <div>
              <strong>{title}</strong>
              <p>{copy}</p>
            </div>
            <button type="button" role="switch" aria-checked={settings[key]} aria-label={title} className={`switch ${settings[key] ? "on" : ""}`} onClick={() => toggle(key)}>
              <i />
            </button>
          </div>
        ))}
        <div className="panel-actions" style={{ justifyContent: "space-between" }}>
          {onLeave ? (
            <button className="btn danger" onClick={onLeave}>
              Leave Match
            </button>
          ) : (
            <span />
          )}
          <button className="btn primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
