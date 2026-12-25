import { motion } from "framer-motion";
import type { GameView } from "../net/client";
import explodingKitten from "../assets/cards/image_107b250e.jpg";
import defuse from "../assets/cards/image_30541a6.jpg";
import { avatarFor } from "./avatars";
import { Icon } from "./Icon";

function place(index: number) {
  const n = index + 1;
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  if (n % 10 === 1) return `${n}st`;
  if (n % 10 === 2) return `${n}nd`;
  if (n % 10 === 3) return `${n}rd`;
  return `${n}th`;
}

export function GameOver({
  view,
  onLobby,
  onPlayAgain,
}: {
  view: GameView;
  onLobby: () => void;
  onPlayAgain: () => void;
}) {
  const you = view.players.find((player) => player.id === view.you);
  const youWon = view.winnerName === you?.name;
  const ranked = [...view.players].sort((a, b) => Number(b.alive) - Number(a.alive));
  const survivors = ranked.filter((player) => player.alive).length;

  return (
    <motion.main
      className="results"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <header className="split">
        <span className="hud-code">Room {view.code}</span>
      </header>
      <motion.section
        className={`outcome ${youWon ? "" : "loss"}`}
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 280, damping: 22 }}
      >
        <div className="outcome-art">
          <img src={youWon ? defuse : explodingKitten} alt="" />
          <span className="badge">{youWon ? "Winner" : "Boom!"}</span>
        </div>
        <div>
          <h1>{youWon ? "Last Cat Standing!" : "You Exploded!"}</h1>
          <p className="muted">
            {youWon
              ? `You outlasted ${Math.max(view.players.length - survivors, 0)} players.`
              : `${view.winnerName ?? "Someone"} wins.`}
          </p>
        </div>
      </motion.section>
      <section className="standings">
        <h2>Final Standings</h2>
        {ranked.map((player, index) => (
          <motion.div
            key={player.id}
            className={`standing ${player.alive ? "winner" : ""}`}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.08 + index * 0.06 }}
          >
            <div className="person">
              <span className="mono">{place(index)}</span>
              <img className="avatar sm" src={avatarFor(player.id)} alt="" />
              <div>
                <strong>{player.name}</strong>
                <p className="muted">
                  {player.alive ? `Survived with ${player.handCount} cards` : "Exploded"}
                </p>
              </div>
            </div>
            <Icon name={player.alive ? "emoji_events" : "local_fire_department"} fill />
          </motion.div>
        ))}
      </section>
      <div className="btn-row">
        <button className="btn secondary" onClick={onLobby}>
          Back to Lobby
        </button>
        <button className="btn primary" onClick={onPlayAgain}>
          Play Again
        </button>
      </div>
    </motion.main>
  );
}
