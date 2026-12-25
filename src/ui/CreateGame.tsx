import { AVATARS, type AvatarId } from "./avatars";
import { Icon } from "./Icon";

type Props = {
  name: string;
  avatar: AvatarId;
  faster: boolean;
  portrait: boolean;
  error: string | null;
  onName: (value: string) => void;
  onAvatar: (id: AvatarId) => void;
  onFaster: (value: boolean) => void;
  onBack: () => void;
  onCreate: () => void;
};

export function CreateGame({ name, avatar, faster, portrait, error, onName, onAvatar, onFaster, onBack, onCreate }: Props) {
  return (
    <section className="form-screen">
      <button className="back-link" type="button" onClick={onBack}>
        <Icon name="arrow_back" /> Back
      </button>
      <div className="form-card">
        <h1>CREATE A ROOM</h1>
        <p className="lede">Get your friends together. Make questionable decisions.</p>
        <div className="form-stack">
          <div className="field">
            <label htmlFor="create-name">{portrait ? "Your nickname" : "Player nickname"}</label>
            <input id="create-name" value={name} maxLength={16} onChange={(event) => onName(event.target.value)} />
          </div>
          <div className="field">
            <span className="label">{portrait ? "Choose your kitten" : "Choose kitten avatar"}</span>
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
          <div className="toggle-row">
            <div>
              <strong>Faster Game</strong>
              <p>Smaller starting deck for quick rounds</p>
            </div>
            <button
              type="button"
              className={`switch ${faster ? "on" : ""}`}
              aria-pressed={faster}
              onClick={() => onFaster(!faster)}
            >
              <i />
            </button>
          </div>
          <button className="btn primary wide" disabled={!name.trim()} onClick={onCreate}>
            Create Room <Icon name="arrow_forward" />
          </button>
          {error ? <p className="muted">{error}</p> : null}
        </div>
      </div>
    </section>
  );
}
