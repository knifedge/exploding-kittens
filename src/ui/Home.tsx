import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import explodingKitten from "../assets/cards/image_107b250e.jpg";
import defuse from "../assets/cards/image_30541a6.jpg";
import nope from "../assets/cards/image_5a993edd.jpg";
import { avatarFor } from "./avatars";
import { Icon } from "./Icon";
import { BottomNav, TopBar } from "./Shell";

type Props = {
  name: string;
  code: string;
  error: string | null;
  rejoining?: boolean;
  onName: (value: string) => void;
  onCode: (value: string) => void;
  onCreate: () => void;
  onJoin: () => void;
  onGuide: () => void;
};

export function Home({
  name,
  code,
  error,
  rejoining = false,
  onName,
  onCode,
  onCreate,
  onJoin,
  onGuide,
}: Props) {
  const [joinOpen, setJoinOpen] = useState(false);
  const ready = Boolean(name.trim()) && !rejoining;

  return (
    <motion.div
      className="app-frame with-nav"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
    >
      <TopBar />
      <main className="page">
        <motion.section
          className="hero"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
        >
          <div className="profile-row">
            <div className="profile">
              <img className="avatar" src={avatarFor(name || "you")} alt="" />
              <div>
                <h1>{name.trim() || "Player"}</h1>
                <p className="muted">{rejoining ? "Rejoining…" : "Ready to defuse"}</p>
              </div>
            </div>
            <span className="status-pill">
              <span className="status-dot" />
              Online
            </span>
          </div>

          <div className="fan-preview">
            <div className="fan">
              {[explodingKitten, defuse, nope].map((src, index) => (
                <motion.img
                  key={src}
                  src={src}
                  alt=""
                  initial={{ opacity: 0, y: 10, rotate: 0 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    rotate: index === 0 ? -6 : index === 2 ? 6 : 0,
                  }}
                  transition={{ delay: 0.08 + index * 0.06 }}
                />
              ))}
            </div>
            <div>
              <strong>2 to 5 players</strong>
              <p className="muted">Draw cards, dodge bombs, and save your Defuse.</p>
            </div>
          </div>

          <label>
            Your name
            <input
              value={name}
              maxLength={20}
              disabled={rejoining}
              onChange={(event) => onName(event.target.value)}
            />
          </label>

          <div className="btn-row">
            <motion.button
              className="btn primary"
              onClick={onCreate}
              disabled={!ready || rejoining}
              whileTap={ready ? { scale: 0.97 } : undefined}
            >
              <Icon name="add_circle" />
              Create Room
            </motion.button>
            <motion.button
              className="btn secondary"
              onClick={() => setJoinOpen((open) => !open)}
              disabled={rejoining}
              whileTap={{ scale: 0.97 }}
            >
              <Icon name="pin" />
              Join Code
            </motion.button>
          </div>

          <AnimatePresence>
            {joinOpen ? (
              <motion.form
                className="join-form"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={(event) => {
                  event.preventDefault();
                  onJoin();
                }}
              >
                <input
                  aria-label="Room code"
                  placeholder="Enter code"
                  value={code}
                  maxLength={6}
                  autoCapitalize="characters"
                  onChange={(event) => onCode(event.target.value.toUpperCase())}
                />
                <button className="btn gold" type="submit" disabled={!ready || code.trim().length !== 6}>
                  Go
                </button>
              </motion.form>
            ) : null}
          </AnimatePresence>
          {error ? <p className="error">{error}</p> : null}
        </motion.section>
      </main>
      <BottomNav active="lobby" onLobby={() => undefined} onCards={onGuide} />
    </motion.div>
  );
}
