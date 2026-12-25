import { useState } from "react";
import { motion } from "framer-motion";
import type { CardView } from "../net/client";
import { CardExplain } from "./CardExplain";
import { CardFace } from "./CardFace";

type Props = {
  cards: CardView[];
  selected: number[];
  onToggle: (id: number) => void;
};

export function Hand({ cards, selected, onToggle }: Props) {
  const [explain, setExplain] = useState<CardView | null>(null);

  return (
    <>
      <div className="hand">
        {cards.map((card) => {
          const isSelected = selected.includes(card.id);
          return (
            <motion.div
              key={card.id}
              className="card-slot"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: isSelected ? -12 : 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 28 }}
            >
              <motion.button
                type="button"
                className={`card kind-${card.kind} ${card.kind === "defuse" ? "defuse" : ""} ${isSelected ? "selected" : ""}`}
                onClick={() => onToggle(card.id)}
                aria-pressed={isSelected}
                aria-label={card.title}
                whileTap={{ scale: 0.96 }}
              >
                <CardFace kind={card.kind} title={card.title} />
              </motion.button>
              <button
                type="button"
                className="card-explain"
                onClick={() => setExplain(card)}
                aria-label={`Explain ${card.title}`}
              >
                Explain
              </button>
            </motion.div>
          );
        })}
      </div>
      <CardExplain card={explain} onClose={() => setExplain(null)} />
    </>
  );
}
