import type { LobbyView } from "../net/client";
import { avatarFor, type AvatarId } from "./avatars";
import { Icon } from "./Icon";

type Props = {
  view: LobbyView;
  avatar: AvatarId;
  portrait: boolean;
  error: string | null;
  onStart: () => void;
  onLeave: () => void;
  onCopy: () => void;
  onSettings: () => void;
};

export function Lobby({ view, avatar, portrait, error, onStart, onLeave, onCopy, onSettings }: Props) {
  const host = view.you === view.hostId;
  const seats = Array.from({ length: 5 }, (_, index) => view.players[index] ?? null);

  return (
    <section className={`lobby-screen ${portrait ? "portrait" : ""}`}>
      <div className="lobby-top">
        <button className="back-link" type="button" onClick={onLeave}>
          <Icon name="arrow_back" /> {portrait ? "" : "Leave"}
        </button>
        {portrait ? (
          <span className="wordmark">
            BOOM<span>KITTY</span>
          </span>
        ) : (
          <div className="room-code-block">
            <span className="label">Room code</span>
            <div className="room-code-row">
              <div className="room-code">{view.code}</div>
              <button className="icon-btn boxed" type="button" aria-label="Copy room code" onClick={onCopy}>
                <Icon name="content_copy" />
              </button>
            </div>
          </div>
        )}
        <div className="hud-tools">
          <button className="icon-btn" type="button" aria-label="Settings" onClick={onSettings}>
            <Icon name="settings" />
          </button>
        </div>
      </div>
      {portrait ? (
        <div className="room-code-block portrait-code">
          <span className="label">Room code</span>
          <div className="room-code-row">
            <div className="room-code">{view.code}</div>
            <button className="icon-btn boxed" type="button" aria-label="Copy room code" onClick={onCopy}>
              <Icon name="content_copy" />
            </button>
          </div>
        </div>
      ) : null}
      <div className="lobby-table" />
      <div className="seat-row">
        {seats.map((player, index) =>
          player ? (
            <div className={`seat ${player.id === view.you ? "you" : ""}`} key={player.id}>
              <img className="avatar" src={avatarFor(player.id, view.you, avatar, view.players.map((seat) => seat.id))} alt="" />
              <strong>
                <i className="ready-dot" />
                {player.name}
              </strong>
              <small className={player.id === view.hostId ? "host" : ""}>
                {!player.connected ? "AWAY" : player.id === view.hostId ? "HOST" : "READY"}
              </small>
            </div>
          ) : (
            <div className="seat empty" key={`empty-${index}`}>
              <div className="empty-seat">
                <Icon name="person_add" />
              </div>
              <span className="muted">{portrait ? "OPEN SEAT" : "Waiting for player"}</span>
            </div>
          ),
        )}
      </div>
      <div className="lobby-bottom">
        <div className="meta">
          <div>
            {view.players.length} / 5 PLAYERS
          </div>
          <div className={portrait ? "faster-chip" : ""}>Faster Game: {view.fasterGame ? "ON" : "OFF"}</div>
        </div>
        {host ? (
          <button className="btn primary" disabled={view.players.length < 2} onClick={onStart}>
            Start Game <Icon name="play_arrow" />
          </button>
        ) : (
          <span className="muted">Waiting for host</span>
        )}
      </div>
      {error ? <p className="error-toast">{error}</p> : null}
    </section>
  );
}
