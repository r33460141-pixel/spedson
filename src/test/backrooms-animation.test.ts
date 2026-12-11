import { requireValue } from "@/lib/required-value";
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { CLARK_RUN_CLIP, clarkRunningClip, FIST_WIDTH, FIST_DISTANCE, FIST_HEIGHT, fistDistance, GUN_CLIPS, locomotionClip, playerAnimation } from "@/backrooms/animation";
import { boneSegment, visibleBounds, ARM_LENGTH_SCALE, ARM_THICKNESS_SCALE } from "@/backrooms/viewmodel-rig";
describe("Backrooms supplied animations", () => {
    it("uses only Clark's supplied Mixamo run and removes horizontal root travel", () => {
        const clip = new THREE.AnimationClip(CLARK_RUN_CLIP, 1, [
            new THREE.VectorKeyframeTrack("Hips_00.position", [0, .5, 1], [1, 2, 3, 4, 5, 6, 7, 8, 9]),
            new THREE.NumberKeyframeTrack("Head_021.rotation[x]", [0, 1], [0, .5]),
        ]);
        const run = clarkRunningClip(clip);
        expect(run.name).toBe("mixamo.com");
        expect(Array.from(requireValue(run.tracks[0]).values)).toEqual([1, 2, 3, 1, 2, 6, 1, 2, 9]);
        expect(Array.from(requireValue(clip.tracks[0]).values)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
        expect(requireValue(run.tracks[1]).values).toEqual(requireValue(clip.tracks[1]).values);
    });
    it("frames the supplied fists larger and closer without changing the rig proportions", () => {
        expect(FIST_WIDTH).toBe(.48);
        expect(FIST_DISTANCE).toBe(.32);
        expect(FIST_HEIGHT).toBe(-.18);
        expect(fistDistance(834 / 676)).toBe(.32);
        expect(fistDistance(390 / 844)).toBeCloseTo(.657887);
        expect(fistDistance(.95)).toBe(.32);
    });
    it("shortens sleeves by 20 percent and thickens them by 15 percent", () => {
        expect(ARM_LENGTH_SCALE).toBe(.8);
        expect(ARM_THICKNESS_SCALE).toBe(1.15);
    });
    it("uses walking and running motion for moving players, not stationary players", () => {
        expect(playerAnimation(false, false, false).mode).toBe("idle");
        expect(playerAnimation(true, false, false).mode).toBe("walk");
        expect(playerAnimation(true, true, false).mode).toBe("run");
        expect(playerAnimation(true, true, true).speed).toBeLessThan(playerAnimation(true, false, false).speed);
    });
    it("keeps the gun steady while aiming instead of playing the sprint animation", () => {
        expect(locomotionClip(true, true, true)).toBe(GUN_CLIPS.walk);
        expect(locomotionClip(true, true, false)).toBe(GUN_CLIPS.run);
        expect(locomotionClip(false, false, false)).toBe(GUN_CLIPS.idle);
    });
    it("does not size the fists from the hidden skybox", () => {
        const root = new THREE.Group();
        root.add(new THREE.Mesh(new THREE.BoxGeometry(.5, .2, .4)));
        const skybox = new THREE.Mesh(new THREE.BoxGeometry(50, 50, 50));
        skybox.visible = false;
        root.add(skybox);
        expect(visibleBounds(root).getSize(new THREE.Vector3()).x).toBeCloseTo(.5);
    });
    it("sizes the gun sleeve to the elbow-to-wrist distance instead of stretching it", () => {
        const elbow = new THREE.Bone(), wrist = new THREE.Bone();
        wrist.position.y = .25;
        elbow.add(wrist);
        elbow.updateMatrixWorld(true);
        const sleeve = boneSegment(elbow, wrist, .03, new THREE.MeshStandardMaterial());
        expect(sleeve?.parent).toBe(elbow);
        expect(sleeve?.position.y).toBeCloseTo(.125);
        expect(sleeve ? visibleBounds(sleeve).getSize(new THREE.Vector3()).y : 0).toBeCloseTo(.25);
        expect(boneSegment(elbow, elbow, .03, new THREE.MeshStandardMaterial())).toBeNull();
    });
});
