import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  savedMaterialOwner,
  toggleSavedStudyMaterial,
  useSavedStudyMaterials,
} from "@/lib/enem/saved-study-materials";
import { STUDY_MATERIALS } from "@/lib/enem/study-materials";

const first = STUDY_MATERIALS[0]!.url;
const second = STUDY_MATERIALS[1]!.url;

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

it("keeps visitor saves in guest mode and isolates different accounts", () => {
  const { result, rerender } = renderHook<Set<string>, { mode: string; id?: string }>(
    ({ mode, id }: { mode: string; id?: string }) =>
      useSavedStudyMaterials(savedMaterialOwner(mode, id)),
    { initialProps: { mode: "none" } },
  );
  act(() => {
    expect(toggleSavedStudyMaterial("guest", first)).toBe(true);
  });
  expect(result.current).toEqual(new Set([first]));
  rerender({ mode: "guest" });
  expect(result.current).toEqual(new Set([first]));
  rerender({ mode: "loading" });
  expect(result.current.size).toBe(0);
  rerender({ mode: "user", id: "synthetic-a" });
  expect(result.current.size).toBe(0);
  act(() => {
    expect(toggleSavedStudyMaterial("user:synthetic-a", second)).toBe(true);
  });
  expect(result.current).toEqual(new Set([second]));
  rerender({ mode: "user", id: "synthetic-b" });
  expect(result.current.size).toBe(0);
  rerender({ mode: "none" });
  expect(result.current).toEqual(new Set([first]));
});

it("keeps independent saves and refreshes a second-tab storage update", () => {
  const { result } = renderHook(() => useSavedStudyMaterials("guest"));
  act(() => {
    toggleSavedStudyMaterial("guest", first);
    toggleSavedStudyMaterial("guest", second);
  });
  expect(result.current).toEqual(new Set([first, second]));
  const firstKey = Object.keys(localStorage).find((key) => key.endsWith(first));
  if (!firstKey) throw new Error("Expected the saved material key");
  act(() => {
    localStorage.removeItem(firstKey);
    window.dispatchEvent(new StorageEvent("storage", { key: firstKey, storageArea: localStorage }));
  });
  expect(result.current).toEqual(new Set([second]));
});

it("reports a failed browser write and ignores URLs outside the catalog", () => {
  const { result } = renderHook(() => useSavedStudyMaterials("guest"));
  const write = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("Storage unavailable", "QuotaExceededError");
  });
  act(() => {
    expect(toggleSavedStudyMaterial("guest", first)).toBeNull();
  });
  expect(write).toHaveBeenCalledTimes(1);
  act(() => {
    expect(toggleSavedStudyMaterial("guest", "https://example.com/")).toBeNull();
  });
  expect(write).toHaveBeenCalledTimes(1);
  expect(result.current.size).toBe(0);
});
