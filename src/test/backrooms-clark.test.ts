import { describe, expect, it } from "vitest";
import { applySnapshot, createSession, hitMonster, shoot, snapshot } from "@/backrooms/rules";
import { actionSchema, snapshotSchema } from "@/backrooms/network";

describe("Captain Clark pistol hits", () => {
  it("enters crouch on exactly the fifth confirmed shot, not the first four", () => {
    const s = createSession(1);
    s.inv.gun = true; s.inv.loaded = 10;
    s.monster.active = true; s.monster.x = 9; s.monster.z = 4;
    s.body.x = 7; s.body.z = 4;
    for (let i = 1; i <= 5; i++) {
      const result = shoot(s, -Math.PI / 2, 0);
      expect(result.hit).toBe(true);
      if (result.hit) hitMonster(s);
      expect(s.monster.clarkHits).toBe(i);
      expect(s.monster.crouched).toBe(i === 5);
    }
    hitMonster(s);
    expect(s.monster.clarkHits).toBe(5);
  });
  it("does not count misses or hits against Entity 3", () => {
    const s = createSession(1);
    s.inv.gun = true; s.inv.loaded = 10; s.monster.active = true;
    const result = shoot(s, 0, 0);
    expect(result.hit).toBe(false);
    if (result.hit) hitMonster(s);
    expect(s.monster.clarkHits).toBe(0);
    const entity = createSession(0); entity.monster.active = true;
    for (let i = 0; i < 5; i++) hitMonster(entity);
    expect(entity.monster.crouched).toBe(false);
  });
  it("shares the fifth-hit crouch state with guests and resets it for a new level", () => {
    const host = createSession(1), guest = createSession(1);
    host.monster.active = true;
    for (let i = 0; i < 5; i++) hitMonster(host);
    const packet = snapshotSchema.parse(snapshot(host));
    expect(applySnapshot(guest, packet)).toBe(true);
    expect(guest.monster.clarkHits).toBe(5);
    expect(guest.monster.crouched).toBe(true);
    expect(actionSchema.safeParse({ kind: "hit" }).success).toBe(true);
    expect(createSession(4).monster.clarkHits).toBe(0);
  });
});