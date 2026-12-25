import { useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import type { CardKind } from "../net/client";
import { TITLES } from "../net/client";
import { ABILITIES, CARD_ORDER } from "./cardInfo";
import { CardFace } from "./CardFace";
import { Icon } from "./Icon";
import { BottomNav, TopBar } from "./Shell";

const COUNTS: Record<CardKind, number> = {
  explodingKitten: 4,
  defuse: 6,
  attack: 4,
  skip: 4,
  favor: 4,
  shuffle: 4,
  seeTheFuture: 5,
  nope: 5,
  tacocat: 4,
  cattermelon: 4,
  potatoCat: 4,
  beardCat: 4,
  rainbowRalphingCat: 4,
};

const BLURBS: Record<CardKind, string> = {
  explodingKitten: "Boom unless defused",
  defuse: "Cut the bomb fuse",
  attack: "Force 2 turns",
  skip: "End turn safely",
  favor: "Take 1 card",
  shuffle: "Mix the draw pile",
  seeTheFuture: "Peek top 3 cards",
  nope: "Cancel any action",
  tacocat: "Pair steals 1 card",
  cattermelon: "Pair steals 1 card",
  potatoCat: "Pair steals 1 card",
  beardCat: "Pair steals 1 card",
  rainbowRalphingCat: "Pair steals 1 card",
};

const CATS = new Set<CardKind>([
  "tacocat",
  "cattermelon",
  "potatoCat",
  "beardCat",
  "rainbowRalphingCat",
]);

export function CardGuide({
  onClose,
  tableEnabled = false,
}: {
  onClose: () => void;
  tableEnabled?: boolean;
}) {
  const [filter, setFilter] = useState<"all" | "action" | "cats">("all");
  const [open, setOpen] = useState<CardKind | null>(null);
  const cards = CARD_ORDER.filter((kind) => {
    if (filter === "cats") return CATS.has(kind);
    if (filter === "action") return !CATS.has(kind);
    return true;
  });

  return (
    <motion.div
      className="app-frame with-nav"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
    >
      <TopBar />
      <main className="page">
        <div className="codex-head">
          <h1>Card Codex</h1>
          <span className="mono muted">56-card deck</span>
        </div>
        <div className="tabs" role="tablist" aria-label="Card categories">
          {(["all", "action", "cats"] as const).map((tab) => (
            <button
              key={tab}
              role="tab"
              aria-selected={filter === tab}
              className={filter === tab ? "active" : ""}
              onClick={() => setFilter(tab)}
            >
              {tab === "all" ? "All" : tab === "action" ? "Action" : "Cats"}
            </button>
          ))}
        </div>
        <section className="codex-grid">
          {cards.map((kind, index) => (
            <motion.button
              key={kind}
              className={`codex-card ${kind === "explodingKitten" ? "kitten" : ""} ${kind === "defuse" ? "defuse" : ""}`}
              onClick={() => setOpen(kind)}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03 }}
              whileTap={{ scale: 0.98 }}
            >
              <CardFace kind={kind} />
              <div className="codex-meta">
                <strong>{TITLES[kind]}</strong>
                <span
                  className={`mono ${kind === "explodingKitten" ? "count-error" : ""} ${kind === "defuse" ? "count-defuse" : ""}`}
                >
                  x{COUNTS[kind]}
                </span>
              </div>
              <p>{BLURBS[kind]}</p>
            </motion.button>
          ))}
        </section>
      </main>
      {createPortal(
        <AnimatePresence>
        {open ? (
          <motion.div
            className="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(null)}
          >
            <motion.div
              className="modal"
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="guide-head">
                <div>
                  <h2>{TITLES[open]}</h2>
                  <span className="mono">x{COUNTS[open]} in deck</span>
                </div>
                <button className="icon-btn" aria-label="Close card detail" onClick={() => setOpen(null)}>
                  <Icon name="close" />
                </button>
              </div>
              <div className="modal-art">
                <CardFace kind={open} />
                <p className="muted">{ABILITIES[open]}</p>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
        </AnimatePresence>,
        document.body,
      )}
      <BottomNav
        active="cards"
        onLobby={onClose}
        onCards={() => undefined}
        tableEnabled={tableEnabled}
        onTable={onClose}
      />
    </motion.div>
  );
}
