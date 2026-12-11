import * as THREE from "three";

// The USDZ gallery bakes only rig 0's crouch walk; rigs 1–7 retain static poses.
// All eight use matching numbered joints, offset by 84 per gallery rig.
export const HAZMAT_FACING = Math.PI;
export function hazmatPose(moving: boolean, sprint: boolean, crouch: boolean) {
  return crouch ? moving ? 0 : 4 : moving ? sprint ? 5 : 2 : 7;
}
export function hazmatClips(source: THREE.Object3D, retained: THREE.Object3D) {
  return source.animations.map((clip, index) => {
    const tracks = clip.tracks.flatMap(track => {
      const match = /^(n\d+)\.(.+)$/.exec(track.name);
      if (!match || !match[1] || !match[2]) return [];
      const name = `n${Number(match[1].slice(1)) - index * 84}`;
      if (!retained.getObjectByName(name)) return [];
      const copy = track.clone(); copy.name = `${name}.${match[2]}`;
      // Simulation owns travel. Preserve authored vertical crouching, not root sliding.
      if (name === "n7" && match[2] === "position") {
        for (let i = 0; i < copy.values.length; i += 3) {
          copy.values[i] = (copy.values[0] ?? 0); copy.values[i + 2] = (copy.values[2] ?? 0);
        }
      }
      return [copy];
    });
    return new THREE.AnimationClip(`Hazmat · Armature${index ? `.${String(index).padStart(3, "0")}` : ""} · mixamo.com`, clip.duration, tracks);
  });
}