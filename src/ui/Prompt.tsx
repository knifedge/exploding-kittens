import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import type { CardKind, CardView, GameView, PublicPlayer } from "../net/client";
import { TITLES } from "../net/client";
import { CardFace } from "./CardFace";

type Props = {
  view: GameView;
  targets: PublicPlayer[];
  naming: boolean;
  pickingTarget: boolean;
  onTarget: (id: string) => void;
  onNamed: (kind: CardKind) => void;
  onNope: () => void;
  onPass: () => void;
  onFavor: (cardId: number) => void;
  onDefuse: () => void;
  onInsert: (index: number) => void;
  onAckPeek: () => void;
  onCancelPick: () => void;
};

const NAMEABLE: CardKind[] = [
  "defuse",
  "attack",
  "skip",
  "favor",
  "shuffle",
  "seeTheFuture",
  "nope",
  "tacocat",
  "cattermelon",
  "potatoCat",
  "beardCat",
  "rainbowRalphingCat",
];

function sheet(id: string, children: ReactNode) {
  return (
    <motion.div
      key={id}
      className="sheet"
      initial={{ y: 56, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 40, opacity: 0 }}
      transition={{ type: "spring", stiffness: 400, damping: 34 }}
    >
      {children}
    </motion.div>
  );
}

function promptSheet(props: Props) {
  const { view } = props;
  if (props.pickingTarget) {
    return sheet(
      "target",
      <>
        <h3>Choose a player</h3>
        {props.targets.map((player) => (
          <button key={player.id} className="btn secondary" onClick={() => props.onTarget(player.id)}>
            {player.name}
          </button>
        ))}
        <button className="btn" onClick={props.onCancelPick}>
          Cancel
        </button>
      </>,
    );
  }
  if (props.naming) {
    return sheet(
      "naming",
      <>
        <h3>Name a card</h3>
        <div className="name-grid">
          {NAMEABLE.map((kind) => (
            <button key={kind} className="name-card" onClick={() => props.onNamed(kind)}>
              <CardFace kind={kind} />
              <span>{TITLES[kind]}</span>
            </button>
          ))}
        </div>
        <button className="btn" onClick={props.onCancelPick}>
          Cancel
        </button>
      </>,
    );
  }
  const prompt = view.prompt;
  if (!prompt) return null;
  if (prompt.type === "wait") {
    return sheet("wait", <p>{prompt.message}</p>);
  }
  if (prompt.type === "nope") {
    return sheet(
      "nope",
      <>
        <h3>
          {prompt.by} played {prompt.play}
        </h3>
        <button className="btn primary" onClick={props.onNope}>
          Nope
        </button>
        <button className="btn secondary" onClick={props.onPass}>
          Pass
        </button>
      </>,
    );
  }
  if (prompt.type === "favor") {
    return sheet(
      "favor",
      <>
        <h3>{prompt.from} wants a card</h3>
        <div className="favor-grid">
          {view.hand.map((card: CardView) => (
            <button key={card.id} className="favor-card" onClick={() => props.onFavor(card.id)}>
              <CardFace kind={card.kind} title={card.title} />
              <span>Give {card.title}</span>
            </button>
          ))}
        </div>
      </>,
    );
  }
  if (prompt.type === "defuse") {
    return sheet(
      "defuse",
      <>
        <h3>You drew an Exploding Kitten</h3>
        <div className="prompt-cards">
          <CardFace kind="explodingKitten" className="prompt-card" />
          <CardFace kind="defuse" className="prompt-card" />
        </div>
        <button className="btn primary" onClick={props.onDefuse}>
          Defuse
        </button>
      </>,
    );
  }
  if (prompt.type === "insert") {
    return sheet(
      "insert",
      <>
        <h3>Put the kitten back</h3>
        <p className="muted">Only you see this position.</p>
        <div className="name-grid">
          {Array.from({ length: prompt.slots }, (_, index) => (
            <button key={index} className="btn secondary" onClick={() => props.onInsert(index)}>
              {index === 0 ? "Top" : index === prompt.slots - 1 ? "Bottom" : `Position ${index + 1}`}
            </button>
          ))}
        </div>
      </>,
    );
  }
  if (prompt.type === "seeFuture") {
    const cards = view.peek ?? [];
    return sheet(
      "future",
      <>
        <h3>Top of the draw pile</h3>
        <p className="muted">Only you can see these cards.</p>
        {cards.length > 0 ? (
          <ol className="peek-row">
            {cards.map((kind, index) => (
              <li key={`${kind}-${index}`}>
                <span className="mono">{index === 0 ? "1st" : index === 1 ? "2nd" : "3rd"}</span>
                <CardFace kind={kind} />
                <span>{TITLES[kind]}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="muted">No cards left in the draw pile.</p>
        )}
        <button className="btn primary" onClick={props.onAckPeek}>
          Continue
        </button>
      </>,
    );
  }
  return null;
}

export function Prompt(props: Props) {
  const sheetNode = promptSheet(props);
  if (!sheetNode) return null;
  return createPortal(
    <div className="prompt-layer">
      <AnimatePresence>{sheetNode}</AnimatePresence>
    </div>,
    document.body,
  );
}
