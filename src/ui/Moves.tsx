import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Icon } from "./Icon";

function moveIcon(line: string) {
  const text = line.toLowerCase();
  if (text.includes("explod")) return "local_fire_department";
  if (text.includes("wins")) return "emoji_events";
  if (text.includes("defused")) return "health_and_safety";
  if (text.includes("noped") || text.includes("played nope")) return "block";
  if (text.includes("shuffled")) return "shuffle";
  if (text.includes("drew")) return "style";
  if (text.includes("stole") || text.includes("gave") || text.includes("asked")) return "swap_horiz";
  if (text.includes("skipped")) return "skip_next";
  if (text.includes("played")) return "playing_cards";
  return "bolt";
}

export function MovesButton({
  count,
  onClick,
}: {
  count: number;
  onClick: () => void;
}) {
  return (
    <motion.button
      type="button"
      className="moves-btn"
      onClick={onClick}
      whileTap={{ scale: 0.96 }}
      aria-haspopup="dialog"
    >
      <Icon name="history" />
      Moves
      <span className="count-pill">{count}</span>
    </motion.button>
  );
}

export function MovesPopup({
  open,
  log,
  onClose,
}: {
  open: boolean;
  log: string[];
  onClose: () => void;
}) {
  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="modal moves-modal"
            role="dialog"
            aria-labelledby="moves-title"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 28, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="guide-head">
              <div>
                <h2 id="moves-title">Moves</h2>
                <span className="muted">{log.length} plays and turns</span>
              </div>
              <button className="icon-btn" type="button" aria-label="Close moves" onClick={onClose}>
                <Icon name="close" />
              </button>
            </div>
            {log.length === 0 ? (
              <p className="muted">No moves yet.</p>
            ) : (
              <ol className="moves-list">
                {log.map((line, index) => (
                  <motion.li
                    key={`${line}-${index}`}
                    className={index === log.length - 1 ? "latest" : ""}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(index, 8) * 0.03 }}
                  >
                    <span className="move-icon">
                      <Icon name={moveIcon(line)} fill={index === log.length - 1} />
                    </span>
                    <div>
                      <span className="mono">#{index + 1}</span>
                      <p>{line}</p>
                    </div>
                  </motion.li>
                ))}
              </ol>
            )}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
