import { useSyncExternalStore } from "react";
import { STUDY_MATERIALS } from "./study-materials";

const STORAGE_PREFIX = "focli:study-materials:v1:";
const CHANGE_EVENT = "focli:study-materials-changed";
const URLs = new Set(STUDY_MATERIALS.map((item) => item.url));

export function savedMaterialOwner(mode: string, userId?: string) {
  if (mode === "user" && userId) return "user:" + userId;
  return mode === "none" || mode === "guest" ? "guest" : null;
}

function keyFor(owner: string, url: string) {
  return STORAGE_PREFIX + encodeURIComponent(owner) + ":" + url;
}

function readSnapshot(owner: string | null) {
  if (!owner) return "";
  try {
    return [...URLs]
      .filter((url) => window.localStorage.getItem(keyFor(owner, url)) === "1")
      .join("\n");
  } catch {
    return "";
  }
}

function subscribe(onChange: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === null || event.key.startsWith(STORAGE_PREFIX)) onChange();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

export function useSavedStudyMaterials(owner: string | null) {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => readSnapshot(owner),
    () => "",
  );
  return new Set(snapshot ? snapshot.split("\n") : []);
}

export function toggleSavedStudyMaterial(owner: string, url: string): boolean | null {
  if (!URLs.has(url)) return null;
  try {
    const key = keyFor(owner, url);
    const next = window.localStorage.getItem(key) !== "1";
    if (next) window.localStorage.setItem(key, "1");
    else window.localStorage.removeItem(key);
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return next;
  } catch {
    return null;
  }
}
