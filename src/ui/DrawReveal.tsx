import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import type { CardView } from "../net/client";
import { CardFace } from "./CardFace";

export function DrawReveal({
  card,
  onClose,
}: {
  card: CardView | null;
  onClose: () => void;
}) {
  return createPortal(
    <AnimatePresence>
      {card ? (
        <motion.div
          className="modal-backdrop draw-reveal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="modal draw-reveal"
            role="dialog"
            aria-labelledby="draw-title"
            aria-modal="true"
            initial={{ y: 36, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 24, opacity: 0, scale: 0.98 }}
          >
            <h2 id="draw-title">You drew</h2>
            <motion.div
              className="draw-reveal-card"
              initial={{ y: -28, rotate: -8, opacity: 0 }}
              animate={{ y: 0, rotate: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 360, damping: 24 }}
            >
              <CardFace kind={card.kind} title={card.title} />
            </motion.div>
            <p className="draw-reveal-title">{card.title}</p>
            <button className="btn primary" type="button" onClick={onClose}>
              Close
            </button>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
