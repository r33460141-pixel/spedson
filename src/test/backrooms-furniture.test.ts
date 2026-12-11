import { requireValue } from "@/lib/required-value";
import { describe, expect, it } from "vitest";
import { createSession, stepSession } from "@/backrooms/rules";
import { collides } from "@/game/sim";
import { INITIAL_HOTBAR } from "@/backrooms/inventory";
describe("solid Backrooms furniture", () => {
    it("blocks standing players at desk tops in all furnished levels", () => {
        for (const index of [0, 1, 2, 3, 4, 5, 6]) {
            const s = createSession(index), d = requireValue(s.desks[0]);
            expect(collides(s.vox, d.x, 0, d.z)).toBe(true);
            expect(collides(s.vox, d.x, 1.175, d.z)).toBe(false);
        }
    });
    it("leaves former lobby locker positions unobstructed", () => {
        const s = createSession();
        for (const [x, z] of [[23, 170], [43, 160], [33, 100]]) {
            if (x === undefined || z === undefined) throw new Error("Missing position");
            expect(collides(s.vox, x, 0, z)).toBe(false);
        }
    });
    it("stops actual walking at a desk without blocking the approach", () => {
        const s = createSession(), d = requireValue(s.desks[3]);
        Object.assign(s.body, { x: d.x, y: 0, z: d.z + 3 });
        for (let i = 0; i < 50; i++)
            stepSession(s, { forward: 1, strafe: 0, yaw: 0, jump: false, crouch: false, sprint: true }, .05);
        expect(s.body.z).toBeCloseTo(d.z + .95, 2);
    });
    it("permits crouching under open desk space, but not through legs or drawers", () => {
        const s = createSession(), d = requireValue(s.desks[0]);
        s.me.crouch = true;
        expect(collides(s.vox, d.x + .2, 0, d.z)).toBe(false);
        expect(collides(s.vox, d.x - .75, 0, d.z)).toBe(true);
        expect(collides(s.vox, d.x + 1, 0, d.z + .5)).toBe(true);
    });
    it("frees a player standing where a drawer slides open, so they can keep walking", () => {
        const s = createSession(), d = requireValue(s.desks[3]);
        Object.assign(s.body, { x: d.x - .75, y: 0, z: d.z + .95 });
        s.opened.push("drawer-3");
        expect(collides(s.vox, s.body.x, s.body.y, s.body.z)).toBe(true);
        const idle = { forward: 0, strafe: 0, yaw: 0, jump: false, crouch: false, sprint: false };
        stepSession(s, idle, .05);
        expect(collides(s.vox, s.body.x, s.body.y, s.body.z)).toBe(false);
        const before = { x: s.body.x, z: s.body.z };
        for (let i = 0; i < 20; i++)
            stepSession(s, { ...idle, forward: -1 }, .05);
        expect(Math.hypot(s.body.x - before.x, s.body.z - before.z)).toBeGreaterThan(.5);
    });
    it("does not offer blocks in any hotbar slot", () => {
        expect(INITIAL_HOTBAR).toHaveLength(9);
        expect(INITIAL_HOTBAR).not.toContain("blocks");
    });
});
