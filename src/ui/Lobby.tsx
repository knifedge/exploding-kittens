import { motion } from "framer-motion";
import type { LobbyView } from "../net/client";
import { avatarFor } from "./avatars";
import { BottomNav, TopBar } from "./Shell";

type Props = {
  view: LobbyView;
  error: string | null;
  onFaster: (faster: boolean) => void;
  onStart: () => void;
  onLeave: () => void;
  onGuide: () => void;
};

export function Lobby({ view, error, onFaster, onStart, onLeave, onGuide }: Props) {
  const host = view.you === view.hostId;
  return (
    <motion.div
      className="app-frame with-nav"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
    >
      <TopBar />
      <main className="page">
        <section className="hero">
          <p className="muted">Share this code</p>
          <motion.p
            className="room-code"
            data-testid="room-code"
            initial={{ letterSpacing: "0.4em", opacity: 0 }}
            animate={{ letterSpacing: "0.16em", opacity: 1 }}
          >
            {view.code}
          </motion.p>
          <ul className="people">
            {view.players.map((player, index) => (
              <motion.li
                key={player.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <span className="person">
                  <img className="avatar sm" src={avatarFor(player.id)} alt="" />
                  <span>
                    {player.name}
                    {player.id === view.hostId ? " · host" : ""}
                    {player.id === view.you ? " · you" : ""}
                  </span>
                </span>
                <span className="muted">{player.connected ? "ready" : "away"}</span>
              </motion.li>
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
              <motion.button
                className="btn primary"
                onClick={onStart}
                disabled={view.players.length < 2}
                whileTap={view.players.length >= 2 ? { scale: 0.97 } : undefined}
              >
                Start game
              </motion.button>
            </>
          ) : (
            <p className="lede">Waiting for the host to start.</p>
          )}
          <motion.button className="btn secondary" onClick={onLeave} whileTap={{ scale: 0.97 }}>
            Leave game
          </motion.button>
          {error ? <p className="error">{error}</p> : null}
        </section>
      </main>
      <BottomNav active="lobby" onLobby={() => undefined} onCards={onGuide} />
    </motion.div>
  );
}
