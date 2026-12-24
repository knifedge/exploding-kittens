import type { LobbyView } from "../net/client";

type Props = {
  view: LobbyView;
  error: string | null;
  onFaster: (faster: boolean) => void;
  onStart: () => void;
};

export function Lobby({ view, error, onFaster, onStart }: Props) {
  const host = view.you === view.hostId;
  return (
    <main className="screen">
      <p className="eyebrow">Share this code</p>
      <p className="code" data-testid="room-code">
        {view.code}
      </p>
      <ul className="people">
        {view.players.map((player) => (
          <li key={player.id}>
            {player.name}
            {player.id === view.hostId ? " · host" : ""}
            {player.connected ? "" : " · away"}
          </li>
        ))}
      </ul>
      {host ? (
        <>
          <label className="toggle">
            <input
              type="checkbox"
              checked={view.fasterGame}
              onChange={(event) => onFaster(event.target.checked)}
            />
            Faster game
          </label>
          <button className="primary" onClick={onStart} disabled={view.players.length < 2}>
            Start game
          </button>
        </>
      ) : (
        <p className="lede">Waiting for the host to start.</p>
      )}
      {error ? <p className="error">{error}</p> : null}
    </main>
  );
}
