import type { GameView } from "../net/client";
import { avatarFor, type AvatarId } from "./avatars";

export function GameOver({
  view,
  avatar,
  onLobby,
  onPlayAgain,
}: {
  view: GameView;
  avatar: AvatarId;
  onLobby: () => void;
  onPlayAgain: () => void;
}) {
  const you = view.players.find((player) => player.id === view.you);
  const youWon = view.winnerName === you?.name;
  const ranked = [...view.players].sort((a, b) => Number(b.alive) - Number(a.alive));

  return (
    <section className="results-screen overlay">
      <div className="panel results-card center">
        <img className="avatar lg" src={avatarFor(view.you, view.you, avatar)} alt="" />
        <span className="badge">{youWon ? `LAST SURVIVOR · ROOM ${view.code}` : `MATCH OVER · ROOM ${view.code}`}</span>
        <h2>{youWon ? "VICTORY! YOU SURVIVED" : "YOU EXPLODED"}</h2>
        <p className="sub">
          {youWon
            ? "Every other kitten exploded. You outlasted the table."
            : `${view.winnerName ?? "Someone"} is the last cat standing.`}
        </p>
        <div className="standings">
          {ranked.map((player, index) => (
            <div className={`standing ${player.alive ? "win" : ""}`} key={player.id}>
              <span>
                #{index + 1} {player.name}
                {player.id === view.you ? " (You)" : ""}
              </span>
              <span>{player.alive ? `SURVIVED · ${player.handCount} CARDS LEFT` : "EXPLODED"}</span>
            </div>
          ))}
        </div>
        <div className="panel-actions">
          <button className="btn primary" onClick={onPlayAgain}>
            Play Again
          </button>
          <button className="btn" onClick={onLobby}>
            Return to Menu
          </button>
        </div>
      </div>
    </section>
  );
}
