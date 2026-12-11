import { StrictMode } from "react";
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";

const frames = vi.hoisted(() => ({ step: (_state: unknown, _delta: number) => {} }));
vi.mock("@react-three/fiber", () => ({
  useFrame: (callback: typeof frames.step) => { frames.step = callback; },
  useLoader: (_loader: unknown, url: string) => {
    const scene = new THREE.Group();
    const joint = new THREE.Bone(); joint.name = "joint"; scene.add(joint);
    const clip = new THREE.AnimationClip(url.endsWith(".usdz") ? "Idle" : "mixamo.com", 1, [
      new THREE.NumberKeyframeTrack("joint.rotation[x]", [0, 1], [0, .5]),
    ]);
    if (url.endsWith(".usdz")) { scene.animations = [clip]; return scene; }
    return { scene, animations: [clip] };
  },
}));

import { AnimatedCharacter } from "@/backrooms/AnimatedCharacter";
import { createSession } from "@/backrooms/rules";

function view() {
  const parent = document.createElement("div");
  const canvas = document.createElement("canvas"); parent.append(canvas);
  return { parent, state: { gl: { domElement: canvas } } };
}

describe("supplied character playback", () => {
  it("holds Clark at the supplied static pose when he is not running", () => {
    const { parent, state } = view();
    const rendered = render(<StrictMode><AnimatedCharacter /></StrictMode>);
    frames.step(state, .05); frames.step(state, .05);
    expect(parent.dataset["clarkReady"]).toBe("1");
    expect(parent.dataset["clarkRunning"]).toBe("0");
    expect(parent.dataset["clarkClip"]).toBe("static:Idle");
    expect(Number(parent.dataset["clarkAnimationTime"])).toBe(0);
    rendered.unmount();
  });
  it("reads Clark's live movement state without waiting for a React render", () => {
    const { parent, state } = view(), monster = createSession(1).monster;
    monster.state = "stun";
    const rendered = render(<AnimatedCharacter monster={monster} />);
    frames.step(state, .05);
    expect(Number(parent.dataset["clarkAnimationTime"])).toBe(0);
    monster.state = "hunt"; frames.step(state, .05);
    expect(parent.dataset["clarkRunning"]).toBe("1");
    expect(Number(parent.dataset["clarkAnimationTime"])).toBeGreaterThan(0);
    monster.state = "stun"; frames.step(state, .05);
    expect(parent.dataset["clarkRunning"]).toBe("0");
    expect(Number(parent.dataset["clarkAnimationTime"])).toBe(0);
    rendered.unmount();
  });
  it("plays only the supplied Mixamo run and resumes it after a development remount", () => {
    const { parent, state } = view();
    const rendered = render(<StrictMode><AnimatedCharacter running /></StrictMode>);
    frames.step(state, .05);
    const first = Number(parent.dataset["clarkAnimationTime"]);
    frames.step(state, .05);
    expect(parent.dataset["clarkRunning"]).toBe("1");
    expect(first).toBeGreaterThan(0);
    expect(Number(parent.dataset["clarkAnimationTime"])).toBeGreaterThan(first);
    rendered.rerender(<StrictMode><AnimatedCharacter running={false} /></StrictMode>);
    frames.step(state, .05);
    expect(parent.dataset["clarkRunning"]).toBe("0");
    expect(Number(parent.dataset["clarkAnimationTime"])).toBe(0);
    rendered.unmount();
  });
});
