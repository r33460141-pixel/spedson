import { requireValue } from "@/lib/required-value";
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { hazmatClips, hazmatPose, HAZMAT_FACING } from "@/backrooms/hazmat-clips";
describe("supplied hazmat gallery", () => {
    it("retargets all eight gallery rigs to one character without horizontal root sliding", () => {
        const source = new THREE.Group(), retained = new THREE.Group();
        const root = new THREE.Bone();
        root.name = "n7";
        retained.add(root);
        source.animations = Array.from({ length: 8 }, (_, i) => new THREE.AnimationClip("mixamo", 1, [
            new THREE.VectorKeyframeTrack(`n${7 + i * 84}.position`, [0, 1], [1, 97, 2, 5, 71, 9]),
        ]));
        const clips = hazmatClips(source, retained);
        expect(clips).toHaveLength(8);
        for (const clip of clips) {
            expect(requireValue(clip.tracks[0]).name).toBe("n7.position");
            expect(Array.from(requireValue(clip.tracks[0]).values)).toEqual([1, 97, 2, 1, 71, 2]);
        }
        expect(requireValue(requireValue(source.animations[0]).tracks[0]).values[3]).toBe(5);
    });
    it("uses upright poses when standing and the authored crouch walk only when crouching", () => {
        expect(hazmatPose(false, false, false)).toBe(7);
        expect(hazmatPose(true, false, false)).toBe(2);
        expect(hazmatPose(true, true, false)).toBe(5);
        expect(hazmatPose(false, false, true)).toBe(4);
        expect(hazmatPose(true, true, true)).toBe(0);
    });
    it("turns the supplied positive-Z facing toward the player's negative-Z view direction", () => {
        const forward = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), HAZMAT_FACING);
        expect(forward.z).toBeCloseTo(-1);
    });
});
