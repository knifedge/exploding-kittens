import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { GameView } from "../net/client";
import { TITLES } from "../net/client";
import { avatarFor } from "./avatars";
import { CardFace } from "./CardFace";
import { DrawPile } from "./DrawPile";
import { Icon } from "./Icon";
import { MovesButton, MovesPopup } from "./Moves";

export function Table({
  view,
  canAct,
  onDraw,
  onGuide,
  onLeave,
}: {
  view: GameView;
  canAct: boolean;
  onDraw: () => void;
  onGuide: () => void;
  onLeave: () => void;
}) {
  const [movesOpen, setMovesOpen] = useState(false);
  const current = view.players.find((player) => player.id === view.currentPlayerId);
  const opponents = view.players.filter((player) => player.id !== view.you);
  const status =
    view.notice ??
    (view.lastDrawn ? `You drew ${TITLES[view.lastDrawn]}.` : null) ??
    view.log.at(-1) ??
    (view.yourTurn ? "Your turn" : `${current?.name ?? "Someone"} is playing`);
  const drawLabel =
    view.turnsRemaining > 1 ? `Draw Card (${view.turnsRemaining} left)` : "Draw Card";
  const shuffleKey = view.log.filter((line) => line === "The draw pile was shuffled.").length;

  return (
    <>
      <header className="hud">
        <div className="profile">
          <button className="icon-btn" type="button" aria-label="Card guide" onClick={onGuide}>
            <Icon name="style" />
          </button>
          <div>
            <div className="hud-code">{view.code}</div>
            <div className="muted">
              {view.yourTurn ? "Your turn" : `${current?.name ?? "Someone"} is playing`}
              {view.turnsRemaining > 1 ? ` · ${view.turnsRemaining} turns left` : ""}
            </div>
          </div>
        </div>
        <div className="hud-actions">
          <span className="status-pill">{view.drawCount} left</span>
          <button className="icon-btn" type="button" aria-label="Leave game" onClick={onLeave}>
            <Icon name="logout" />
          </button>
        </div>
      </header>

      <section className="opponents" aria-label="Players">
        {opponents.map((player) => (
          <motion.div
            key={player.id}
            layout
            className={`opponent ${player.id === view.currentPlayerId ? "current" : ""}`}
            animate={{ scale: player.id === view.currentPlayerId ? 1.02 : 1 }}
          >
            <div className="avatar-wrap">
              <img className="avatar sm" src={avatarFor(player.id)} alt="" />
              <span className="count-pill">{player.alive ? player.handCount : 0}</span>
            </div>
            <span>
              {player.name}
              {player.alive ? "" : " · out"}
              {player.connected ? "" : " · away"}
            </span>
          </motion.div>
        ))}
      </section>

      <main className="table-main">
        <div className="table-status">
          <div className="profile">
            <Icon name="bolt" fill />
            <AnimatePresence mode="wait">
              <motion.p
                key={status}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
              >
                {status}
              </motion.p>
            </AnimatePresence>
          </div>
          <MovesButton count={view.log.length} onClick={() => setMovesOpen(true)} />
        </div>

        <div className="piles">
          <div className="pile">
            <DrawPile
              count={view.drawCount}
              canAct={canAct}
              shuffleKey={shuffleKey}
              onDraw={onDraw}
            />
            <span>Draw Pile</span>
          </div>
          <div className="pile">
            <AnimatePresence mode="wait">
              {view.discardTop ? (
                <motion.div
                  key={`${view.discardTop}-${view.discardTitle ?? ""}-${view.log.length}`}
                  initial={{ opacity: 0, y: 16, rotate: -8, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                >
                  <CardFace
                    kind={view.discardTop}
                    title={view.discardTitle ?? undefined}
                    className="pile-card"
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  className="pile-empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  Empty
                </motion.div>
              )}
            </AnimatePresence>
            <span>Discard{view.discardTitle ? ` · ${view.discardTitle}` : ""}</span>
          </div>
        </div>

        <motion.button
          className="btn primary"
          disabled={!canAct}
          onClick={onDraw}
          whileTap={canAct ? { scale: 0.97 } : undefined}
        >
          <Icon name="style" />
          {drawLabel}
        </motion.button>
      </main>
      <MovesPopup open={movesOpen} log={view.log} onClose={() => setMovesOpen(false)} />
    </>
  );
}
