import type { GameView } from "../net/client";
import { TITLES } from "../net/client";

export function Table({ view }: { view: GameView }) {
  const current = view.players.find((player) => player.id === view.currentPlayerId);
  return (
    <section className="table">
      <p className="eyebrow">Code {view.code}</p>
      <h2>
        {view.yourTurn ? "Your turn" : `${current?.name ?? "Someone"} is playing`}
        {view.turnsRemaining > 1 ? ` · ${view.turnsRemaining} turns left` : ""}
      </h2>
      <div className="piles">
        <div>
          <strong>{view.drawCount}</strong>
          <span>Draw pile</span>
        </div>
        <div>
          <strong>{view.discardTitle ?? "Empty"}</strong>
          <span>Discard</span>
        </div>
      </div>
      <ul className="people">
        {view.players.map((player) => (
          <li key={player.id} className={player.id === view.currentPlayerId ? "active" : ""}>
            <span>
              {player.name}
              {player.id === view.you ? " · you" : ""}
            </span>
            <span>
              {player.alive ? `${player.handCount} cards` : "exploded"}
              {player.connected ? "" : " · away"}
            </span>
          </li>
        ))}
      </ul>
      {view.lastDrawn ? <p className="notice">You drew {TITLES[view.lastDrawn]}.</p> : null}
      {view.notice ? <p className="notice">{view.notice}</p> : null}
      <ol className="log">
        {view.log.slice(-6).map((line, index) => (
          <li key={`${line}-${index}`}>{line}</li>
        ))}
      </ol>
    </section>
  );
}
