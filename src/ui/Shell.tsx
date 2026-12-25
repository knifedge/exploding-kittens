import type { ReactNode } from "react";
import { Icon } from "./Icon";

export type NavTab = "lobby" | "cards" | "table";

export function TopBar({
  trailing,
}: {
  trailing?: ReactNode;
}) {
  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-mark">
          <Icon name="local_fire_department" fill />
        </div>
        <span className="brand-name">BoomKitty</span>
      </div>
      {trailing}
    </header>
  );
}

export function BottomNav({
  active,
  onLobby,
  onCards,
  onTable,
  tableEnabled = false,
}: {
  active: NavTab;
  onLobby: () => void;
  onCards: () => void;
  onTable?: () => void;
  tableEnabled?: boolean;
}) {
  return (
    <nav className="bottom-nav" aria-label="Primary">
      <button type="button" className={active === "lobby" ? "active" : ""} onClick={onLobby}>
        <Icon name="home" fill={active === "lobby"} />
        <span>Lobby</span>
      </button>
      <button type="button" className={active === "cards" ? "active" : ""} onClick={onCards}>
        <Icon name="style" fill={active === "cards"} />
        <span>Cards</span>
      </button>
      <button
        type="button"
        className={active === "table" ? "active" : ""}
        onClick={onTable}
        disabled={!tableEnabled}
      >
        <Icon name="playing_cards" fill={active === "table"} />
        <span>Table</span>
      </button>
    </nav>
  );
}
