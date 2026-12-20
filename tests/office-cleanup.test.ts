import { expect, it, vi } from "vitest";
import * as THREE from "three";
import { createDayNight } from "../src/client/assets/dayNight.js";
import { setupLighting } from "../src/client/assets/lighting.js";
import { createEffects } from "../src/client/assets/effects.js";
import { useUi } from "../src/client/office-3d/store/ui.js";

it("refreshes static city shadows on time changes and releases the clock on exit", () => {
  vi.useFakeTimers();
  vi.stubGlobal("window", {});
  vi.stubGlobal("location", { search: "" });
  try {
    const scene = new THREE.Scene();
    const lights = setupLighting(scene);
    lights.sun.shadow.autoUpdate = false;
    const cycle = createDayNight(scene, lights);
    expect(lights.sun.shadow.needsUpdate).toBe(true);
    lights.sun.shadow.needsUpdate = false;
    vi.advanceTimersByTime(59_000);
    expect(lights.sun.shadow.needsUpdate).toBe(false);
    vi.advanceTimersByTime(1_000);
    expect(lights.sun.shadow.needsUpdate).toBe(true);
    cycle.dispose();
    expect(window).not.toHaveProperty("__setHour");
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it("drops transient geometry and materials when rebuilding the office", () => {
  const scene = new THREE.Scene();
  const at = new THREE.Vector3();
  const arrived = vi.fn();
  for (let i = 0; i < 5; i++) {
    const fx = createEffects(scene);
    fx.burst(at, [0xffffff], 400);
    fx.update(0.01);
    expect(scene.children[0].visible).toBe(true);
    fx.update(3);
    expect(scene.children[0].visible).toBe(false);
    fx.memo(at, at, 0xffffff, 1, arrived);
    fx.pulse(at, 0xffffff);
    const dispose = vi.fn();
    for (const node of scene.children) {
      const mesh = node as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
      mesh.geometry.addEventListener("dispose", dispose);
      mesh.material.addEventListener("dispose", dispose);
    }
    fx.dispose();
    expect(dispose).toHaveBeenCalledTimes(6);
    expect(scene.children).toHaveLength(0);
  }
  expect(arrived).not.toHaveBeenCalled();
});

it("opens a collapsed dock even when the AI tab was already selected", () => {
  useUi.getState().setTab("ai");
  useUi.getState().toggleDock();
  expect(useUi.getState().dockOpen).toBe(false);
  useUi.getState().setTab("ai");
  expect(useUi.getState().dockOpen).toBe(true);
});
