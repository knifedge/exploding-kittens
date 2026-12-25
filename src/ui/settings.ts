export type Settings = {
  sound: boolean;
  ambience: boolean;
  reducedMotion: boolean;
};

const STORE = "bk-settings";

const DEFAULTS: Settings = {
  sound: true,
  ambience: true,
  reducedMotion: false,
};

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORE);
    if (!raw) return { ...DEFAULTS };
    return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(settings: Settings) {
  try {
    localStorage.setItem(STORE, JSON.stringify(settings));
  } catch {
    // Ignore storage access errors.
  }
}
