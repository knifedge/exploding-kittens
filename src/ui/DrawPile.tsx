import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CARD_BACK } from "./cardArt";

const LAYERS = [0, 1, 2, 3, 4];
const TOP = LAYERS.length - 1;

export function DrawPile({
  count,
  canAct,
  shuffleKey,
  onDraw,
}: {
  count: number;
  canAct: boolean;
  shuffleKey: number;
  onDraw: () => void;
}) {
  const prevCount = useRef(count);
  const prevShuffle = useRef(shuffleKey);
  const [drawing, setDrawing] = useState(false);
  const [shuffling, setShuffling] = useState(false);

  useEffect(() => {
    if (count < prevCount.current) {
      setDrawing(true);
      const timer = window.setTimeout(() => setDrawing(false), 420);
      prevCount.current = count;
      return () => window.clearTimeout(timer);
    }
    prevCount.current = count;
  }, [count]);

  useEffect(() => {
    if (shuffleKey > prevShuffle.current) {
      setShuffling(true);
      const timer = window.setTimeout(() => setShuffling(false), 900);
      prevShuffle.current = shuffleKey;
      return () => window.clearTimeout(timer);
    }
    prevShuffle.current = shuffleKey;
  }, [shuffleKey]);

  const busy = shuffling || drawing;

  return (
    <div className={`pile-stack ${shuffling ? "shuffling" : ""}`}>
      <motion.div
        className="pile-idle"
        animate={busy ? { y: 0 } : { y: [0, -3, 0] }}
        transition={
          busy
            ? { duration: 0.2 }
            : { duration: 2.6, repeat: Infinity, ease: "easeInOut" }
        }
      >
        <div className="pile-back" />
        {LAYERS.map((layer) => {
          const rest = { x: layer * 0.4, y: layer * 0.35, rotate: 0, opacity: 1 };
          return (
            <motion.img
              key={layer}
              className="pile-card pile-layer"
              src={CARD_BACK}
              alt={layer === TOP ? "Draw pile" : ""}
              draggable={false}
              style={{ zIndex: layer }}
              animate={
                shuffling
                  ? {
                      x: [0, layer % 2 === 0 ? -22 : 22, layer % 2 === 0 ? 10 : -10, 0],
                      y: [0, -10 - layer * 2, 5, 0],
                      rotate: [0, layer % 2 === 0 ? -14 : 14, layer % 2 === 0 ? 7 : -7, 0],
                      opacity: 1,
                    }
                  : drawing && layer === TOP
                    ? { x: 0, y: -22, rotate: -8, opacity: 0.2 }
                    : rest
              }
              transition={
                shuffling
                  ? { duration: 0.85, delay: layer * 0.045, ease: "easeInOut" }
                  : drawing
                    ? { duration: 0.22 }
                    : { type: "spring", stiffness: 380, damping: 26 }
              }
            />
          );
        })}
        <motion.button
          type="button"
          className="pile-draw"
          disabled={!canAct}
          onClick={onDraw}
          aria-label="Draw a card"
          whileTap={canAct ? { scale: 0.96 } : undefined}
        />
      </motion.div>
      <AnimatePresence>
        {drawing ? (
          <motion.img
            key={`fly-${count}`}
            className="pile-fly"
            src={CARD_BACK}
            alt=""
            initial={{ y: 0, opacity: 1, scale: 1, rotate: 0 }}
            animate={{ y: 64, opacity: 0, scale: 0.72, rotate: 10 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: "easeIn" }}
          />
        ) : null}
      </AnimatePresence>
      <motion.span
        key={count}
        className="deck-count"
        initial={{ scale: 0.7 }}
        animate={{ scale: 1 }}
      >
        {count}
      </motion.span>
    </div>
  );
}
