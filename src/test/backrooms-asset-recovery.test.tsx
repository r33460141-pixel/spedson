import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { ModelBoundary } from "@/backrooms/ModelBoundary";
import { fallbackMapFaces } from "@/backrooms/fallback-map";
import { MAP_FLOORS } from "@/backrooms/map-data";

describe("missing Backrooms assets", () => {
  it("shows an already checked model immediately after an interaction remount", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
    try {
      const model = <ModelBoundary assetUrl="/cached-interaction-test.glb" fallback={<div>Loading model</div>}><div>Ready model</div></ModelBoundary>;
      const first = render(model);
      await screen.findByText("Ready model");
      first.unmount();
      const second = render(model);
      expect(screen.queryByText("Loading model")).toBeNull();
      expect(screen.getByText("Ready model")).toBeTruthy();
      second.unmount();
    } finally { vi.unstubAllGlobals(); }
  });
  it("does not invoke a model loader when its asset is unavailable", async () => {
    const fetchAsset = vi.fn().mockResolvedValue({ ok: false, status: 404 });
    const loader = vi.fn(() => <div>Model</div>);
    vi.stubGlobal("fetch", fetchAsset);
    try {
      render(<ModelBoundary assetUrl="/missing-lobby-test.glb" fallback={<div>Recovered lobby</div>}>{(() => { const Loader = loader; return <Loader />; })()}</ModelBoundary>);
      await waitFor(() => expect(fetchAsset).toHaveBeenCalledWith("/missing-lobby-test.glb", { method: "HEAD" }));
      expect(loader).not.toHaveBeenCalled();
    } finally { vi.unstubAllGlobals(); }
  });
  it("keeps the game mounted when a model loader throws a 404", () => {
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    function MissingModel(): never { throw new Error("Could not load lobby-restored.glb: 404"); }
    try {
      render(<><ModelBoundary fallback={<div role="status">Recovered map</div>}><MissingModel /></ModelBoundary><input aria-label="Game control" /></>);
      expect(screen.getByRole("status")).toBeTruthy();
      expect(screen.getByRole("textbox", { name: "Game control" })).toBeTruthy();
    } finally { errorLog.mockRestore(); }
  });
  it("reconstructs floor triangles without filling the map's pits", () => {
    const faces = fallbackMapFaces();
    expect(faces.floor.length).toBe(MAP_FLOORS.length * 9);
    expect(faces.floor.slice(0, 9)).toEqual([64.751, 0, 66.751, 67.76, 0, 66.751, 67.2522, 0, 67.1668]);
    expect(faces.walls.length).toBeGreaterThan(0);
    expect([...faces.walls, ...faces.floor, ...faces.ceiling].every(Number.isFinite)).toBe(true);
  });
});