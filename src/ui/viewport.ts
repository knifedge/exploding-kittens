export function bindVisualViewport() {
  const apply = () => {
    const viewport = window.visualViewport;
    const height = Math.round(viewport?.height ?? window.innerHeight);
    const offsetTop = Math.round(viewport?.offsetTop ?? 0);
    const root = document.documentElement;
    root.style.setProperty("--app-height", `${height}px`);
    root.style.setProperty("--app-offset-top", `${offsetTop}px`);
  };

  apply();
  window.visualViewport?.addEventListener("resize", apply);
  window.visualViewport?.addEventListener("scroll", apply);
  window.addEventListener("resize", apply);
  window.addEventListener("orientationchange", apply);
}
