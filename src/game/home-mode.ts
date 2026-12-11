const VISIBILITY_KEY = "speedrun-home-mode-hidden";

// Device-local UI preference; it must not affect game progress or controls.
export function loadHomeModeHidden(storage: Pick<Storage, "getItem">): boolean {
  try { return storage.getItem(VISIBILITY_KEY) === "1"; } catch { return false; }
}
export function saveHomeModeHidden(storage: Pick<Storage, "setItem">, hidden: boolean) {
  try { storage.setItem(VISIBILITY_KEY, hidden ? "1" : "0"); } catch { /* Still toggle for this visit. */ }
}
export function togglesHomeMode(event: Pick<KeyboardEvent, "code" | "repeat" | "ctrlKey" | "metaKey" | "altKey">, typing: boolean) {
  return event.code === "KeyB" && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey && !typing;
}