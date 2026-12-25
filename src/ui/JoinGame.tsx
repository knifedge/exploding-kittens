import { useMemo, useRef } from "react";
import { AVATARS, type AvatarId } from "./avatars";
import { Icon } from "./Icon";

type Props = {
  name: string;
  code: string;
  avatar: AvatarId;
  portrait: boolean;
  error: string | null;
  onName: (value: string) => void;
  onCode: (value: string) => void;
  onAvatar: (id: AvatarId) => void;
  onBack: () => void;
  onJoin: () => void;
};

export function JoinGame({ name, code, avatar, portrait, error, onName, onCode, onAvatar, onBack, onJoin }: Props) {
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const normalized = code.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  const chars = useMemo(() => normalized.padEnd(6, " ").split(""), [normalized]);
  const activeIndex = Math.min(normalized.length, 5);

  const setChar = (index: number, value: string) => {
    const next = chars.map((char, i) => (i === index ? value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(-1) : char.trim()));
    onCode(next.join("").trim());
    if (value && index < 5) inputs.current[index + 1]?.focus();
  };

  return (
    <section className="form-screen">
      <button className="back-link" type="button" onClick={onBack}>
        <Icon name="arrow_back" /> Back
      </button>
      <div className="form-card">
        <h1>JOIN A ROOM</h1>
        <p className="lede">Enter the 6-character code from your host's screen.</p>
        <div className="form-stack">
          <div className="field">
            <span className="label">Room code</span>
            <div className="code-row">
              {chars.map((char, index) => (
                <input
                  key={index}
                  ref={(node) => {
                    inputs.current[index] = node;
                  }}
                  className={`code-box ${index === activeIndex ? "active" : ""}`}
                  value={char.trim()}
                  maxLength={1}
                  onChange={(event) => setChar(index, event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Backspace" && !chars[index].trim() && index > 0) {
                      inputs.current[index - 1]?.focus();
                    }
                  }}
                  onPaste={(event) => {
                    event.preventDefault();
                    onCode(event.clipboardData.getData("text").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6));
                  }}
                />
              ))}
            </div>
            <div className="paste-row">
              <span>Paste a 6-character code anytime.</span>
              <button
                type="button"
                onClick={async () => {
                  const text = await navigator.clipboard.readText();
                  onCode(text.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6));
                }}
              >
                PASTE
              </button>
            </div>
          </div>
          <div className="field">
            <label htmlFor="join-name">{portrait ? "Your nickname" : "Player nickname"}</label>
            <input id="join-name" value={name} maxLength={16} onChange={(event) => onName(event.target.value)} />
          </div>
          <div className="field">
            <span className="label">Choose your kitten</span>
            <div className="avatar-row">
              {AVATARS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`avatar pick ${avatar === item.id ? "selected" : ""}`}
                  onClick={() => onAvatar(item.id)}
                  aria-label={item.label}
                >
                  <img className="avatar" src={item.src} alt="" />
                </button>
              ))}
            </div>
          </div>
          <button className="btn primary wide" disabled={!name.trim() || code.trim().length !== 6} onClick={onJoin}>
            Join Room <Icon name="arrow_forward" />
          </button>
          {error ? <p className="muted">{error}</p> : null}
        </div>
      </div>
    </section>
  );
}
