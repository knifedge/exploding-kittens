import { TITLES, type CardKind } from "../net/client";
import { CARD_HEADER } from "./cardMeta";

const KIND_BY_TITLE = new Map(Object.entries(TITLES).map(([kind, title]) => [title, kind as CardKind]));

function escape(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Bolds player names and tints card names, like the event line in the Stitch screens. */
export function EventText({ text, names }: { text: string; names: string[] }) {
  const terms = [...names, ...KIND_BY_TITLE.keys()].filter(Boolean).sort((a, b) => b.length - a.length);
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(${terms.map(escape).join("|")})(?![\\p{L}\\p{N}])`, "gu");
  return (
    <>
      {text.split(pattern).map((part, index) => {
        if (index % 2 === 0) return part;
        const kind = names.includes(part) ? undefined : KIND_BY_TITLE.get(part);
        return (
          <b key={index} style={kind ? { color: CARD_HEADER[kind].bar } : undefined}>
            {part}
          </b>
        );
      })}
    </>
  );
}
