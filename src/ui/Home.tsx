import { Icon } from "./Icon";

type Props = {
  error: string | null;
  rejoining?: boolean;
  online: boolean;
  portrait: boolean;
  onCreate: () => void;
  onJoin: () => void;
  onGuide: () => void;
  onSettings: () => void;
};

export function Home({ error, rejoining = false, online, portrait, onCreate, onJoin, onGuide, onSettings }: Props) {
  return (
    <section className="home">
      <div className="home-copy">
        <p className="kicker">2-5 player tabletop card game</p>
        <h1 className="wordmark">
          BOOM<span>KITTY</span>
        </h1>
        <p className="lede">
          {rejoining
            ? "Restoring your seat at the table."
            : portrait
              ? "Friendships are temporary. Explosions are forever."
              : "Play with friends. Defuse the chaos. Try not to explode."}
        </p>
        <div className="home-actions">
          <button className="btn primary" disabled={rejoining} onClick={onCreate}>
            Create Game <Icon name="arrow_forward" />
          </button>
          <button className="btn" disabled={rejoining} onClick={onJoin}>
            Join Game {!portrait ? <span className="mono muted">CODE</span> : null}
          </button>
        </div>
        <div className="home-links">
          <button type="button" onClick={onGuide}>
            <Icon name="menu_book" /> How to Play
          </button>
          <button type="button" onClick={onSettings}>
            <Icon name="settings" /> Settings
          </button>
        </div>
        <p className="server-ok">{online ? "SERVERS ONLINE" : "CONNECTING"}</p>
        {error ? <p className="error-toast">{error}</p> : null}
      </div>
    </section>
  );
}
