import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import type { CardView } from "../net/client";
import { ABILITIES } from "./cardInfo";
import { CardFace } from "./CardFace";
import { Icon } from "./Icon";

export function CardExplain({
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
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="modal"
            role="dialog"
            aria-labelledby="explain-title"
            initial={{ y: 36, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="guide-head">
              <div>
                <h2 id="explain-title">{card.title}</h2>
                <span className="muted">What this card does</span>
              </div>
              <button className="icon-btn" type="button" aria-label="Close explanation" onClick={onClose}>
                <Icon name="close" />
              </button>
            </div>
            <div className="modal-art">
              <CardFace kind={card.kind} title={card.title} />
              <p className="muted">{ABILITIES[card.kind]}</p>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
