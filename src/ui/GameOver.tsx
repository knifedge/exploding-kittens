export function GameOver({ winner, youWon }: { winner: string; youWon: boolean }) {
  return (
    <main className="screen">
      <p className="eyebrow">Game over</p>
      <h1>{youWon ? "You win" : `${winner} wins`}</h1>
      <p className="lede">The last player who did not explode wins.</p>
    </main>
  );
}
