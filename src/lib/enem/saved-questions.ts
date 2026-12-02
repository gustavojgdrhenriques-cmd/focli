import { useSyncExternalStore } from "react";

function knownQuestionId(id: string) {
  return /^[a-z0-9-]{1,160}$/i.test(id);
}

const STORAGE_PREFIX = "focli:saved-questions:v1:";
const CHANGE_EVENT = "focli:saved-questions-changed";

function ownerPrefix(owner: string) {
  return STORAGE_PREFIX + encodeURIComponent(owner) + ":";
}

function readSnapshot(owner: string) {
  if (owner === "unavailable") return "";
  try {
    const storage = window.localStorage;
    const prefix = ownerPrefix(owner);
    const ids: string[] = [];
    for (let index = 0; index < storage.length; index++) {
      const key = storage.key(index);
      if (!key?.startsWith(prefix)) continue;
      const id = key.slice(prefix.length);
      if (knownQuestionId(id) && storage.getItem(key) === "1") ids.push(id);
    }
    return ids.sort().join("\n");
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

export function useSavedQuestions(owner: string) {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => readSnapshot(owner),
    () => "",
  );
  return new Set(snapshot ? snapshot.split("\n") : []);
}

export function toggleSavedQuestion(owner: string, id: string): boolean | null {
  if (owner === "unavailable" || !knownQuestionId(id)) return null;
  try {
    const storage = window.localStorage;
    const key = ownerPrefix(owner) + id;
    const next = storage.getItem(key) !== "1";
    if (next) storage.setItem(key, "1");
    else storage.removeItem(key);
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return next;
  } catch {
    return null;
  }
}
