import { useEffect, useState } from "react";

/** The three frames in the Stitch pack: 1440x810, 844x390 and 390x844. */
export type Frame = "landscape" | "short" | "portrait";

export type Viewport = { frame: Frame; width: number; height: number };

const SHORT_MAX_HEIGHT = 480;

function read(): Viewport {
  const width = window.innerWidth;
  const height = window.innerHeight;
  // Matches the CSS `orientation: portrait` query, which includes square windows.
  const frame = height >= width ? "portrait" : height <= SHORT_MAX_HEIGHT ? "short" : "landscape";
  return { frame, width, height };
}

export function useViewport(): Viewport {
  const [viewport, setViewport] = useState(read);
  useEffect(() => {
    const update = () => setViewport(read());
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);
  return viewport;
}
