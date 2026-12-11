import { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { USDLoader } from "three/examples/jsm/loaders/USDLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { SkeletonUtils } from "three-stdlib";
import playerAsset from "@/assets/models/hazmat-upload.usdz.asset.json";
import clarkAsset from "@/assets/models/clark-upload.usdz.asset.json";
import clarkRunningAsset from "@/assets/models/clark-running-upload.glb.asset.json";
import { CLARK_RUN_CLIP, clarkRunningClip, playerAnimation } from "./animation";
import type { Monster, Player } from "./rules";
import { isMesh } from "./viewmodel-rig";
import { hazmatClips, hazmatPose, HAZMAT_FACING } from "./hazmat-clips";

function prepareMeshes(root: THREE.Object3D) {
  root.traverse(o => { if (isMesh(o)) {
    o.castShadow = true; o.frustumCulled = false;
    const copy = (material: THREE.Material) => {
      const m = material.clone();
      if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial) { const surface = m as THREE.MeshStandardMaterial; surface.metalness = 0; surface.metalnessMap = null; surface.roughness = .8; }
      return m;
    };
    o.material = Array.isArray(o.material) ? o.material.map(copy) : copy(o.material);
  } });
}

function fittedWrapper(clone: THREE.Object3D, height: number) {
  clone.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(clone);
  const center = bounds.getCenter(new THREE.Vector3());
  const wrapper = new THREE.Group(), offset = new THREE.Group();
  wrapper.add(offset); offset.add(clone);
  wrapper.scale.setScalar(height / Math.max(bounds.max.y - bounds.min.y, .1));
  // Clips may overwrite root translations, so grounding lives on a separate parent.
  offset.position.set(-center.x, -bounds.min.y, -center.z);
  wrapper.updateMatrixWorld(true);
  return wrapper;
}

function ClarkCharacter({ running, monster }: { running: boolean; monster?: Monster | undefined }) {
  const staticSource = useLoader(USDLoader, clarkAsset.url);
  const runningSource = useLoader(GLTFLoader, clarkRunningAsset.url);
  const model = useMemo(() => {
    const staticClone = SkeletonUtils.clone(staticSource), runningClone = SkeletonUtils.clone(runningSource.scene);
    prepareMeshes(staticClone); prepareMeshes(runningClone);
    const idle = staticSource.animations.find(clip => /idle/i.test(clip.name));
    const supplied = runningSource.animations.find(clip => clip.name === CLARK_RUN_CLIP);
    const clip = supplied ? clarkRunningClip(supplied) : undefined;
    const staticMixer = new THREE.AnimationMixer(staticClone), runningMixer = new THREE.AnimationMixer(runningClone);
    const staticAction = idle ? staticMixer.clipAction(idle) : undefined;
    const runningAction = clip ? runningMixer.clipAction(clip) : undefined;
    staticAction?.play(); runningAction?.play();
    if (staticAction) staticAction.paused = true;
    if (runningAction) runningAction.paused = true;
    staticMixer.update(0); runningMixer.update(0);
    const staticWrapper = fittedWrapper(staticClone, 2.4), runningWrapper = fittedWrapper(runningClone, 2.4);
    const wrapper = new THREE.Group(); wrapper.add(staticWrapper, runningWrapper); runningWrapper.visible = false;
    return { wrapper, staticWrapper, runningWrapper, staticMixer, runningMixer, staticAction, runningAction };
  }, [staticSource, runningSource]);
  useFrame(({ gl }, delta) => {
    const { runningAction, runningMixer, staticMixer, staticWrapper, runningWrapper } = model;
    const isRunning = monster ? monster.state === "hunt" || monster.state === "wander" : running;
    if (runningAction) {
      if (isRunning) { runningAction.paused = false; runningMixer.update(Math.min(delta, .05)); }
      else { runningAction.time = 0; runningAction.paused = true; runningMixer.update(0); staticMixer.update(0); }
    }
    staticWrapper.visible = !isRunning; runningWrapper.visible = isRunning;
    const parent = gl.domElement.parentElement;
    parent?.setAttribute("data-clark-ready", model.staticAction && runningAction ? "1" : "0");
    parent?.setAttribute("data-clark-running", isRunning && runningAction ? "1" : "0");
    parent?.setAttribute("data-clark-clip", isRunning ? runningAction?.getClip().name ?? "missing" : model.staticAction ? "static:Idle" : "static");
    parent?.setAttribute("data-clark-animation-time", String(runningAction?.time ?? 0));
  });
  useEffect(() => {
    // React's development remount cleans up both mixers; restore the supplied poses.
    model.staticAction?.play(); model.runningAction?.play();
    if (model.staticAction) model.staticAction.paused = true;
    if (model.runningAction) model.runningAction.paused = true;
    return () => { model.staticMixer.stopAllAction(); model.runningMixer.stopAllAction(); };
  }, [model]);
  return <group name="uploaded-clark"><primitive object={model.wrapper} /></group>;
}

function HazmatCharacter({ player }: { player: Player }) {
  const source = useLoader(USDLoader, playerAsset.url);
  const model = useMemo(() => {
    const clone = SkeletonUtils.clone(source);
    // The player upload is an animation gallery: retain one complete rig, not eight characters.
    const remove: THREE.Object3D[] = [];
    clone.traverse(o => { if (/^skin[1-7]$/.test(o.name)) remove.push(o); });
    for (const object of remove) object.removeFromParent();
    prepareMeshes(clone);
    const mixer = new THREE.AnimationMixer(clone);
    const clips = hazmatClips(source, clone);
    // Size from an upright pose, not the crouch-walk baked into the first USDZ clip.
    const sourceClip = clips[7] ?? clips[0];
    const action = sourceClip ? mixer.clipAction(sourceClip) : undefined;
    action?.play(); mixer.update(.01);
    const wrapper = fittedWrapper(clone, 1.95);
    const bones: THREE.Bone[] = [];
    clone.traverse(o => { if ((o as THREE.Bone).isBone) bones.push(o as THREE.Bone); });
    const normalized = (bone: THREE.Object3D) => bone.getWorldPosition(new THREE.Vector3());
    const joints: { bone: THREE.Bone; axis: THREE.Vector3; side: number; arm: boolean; previous: THREE.Quaternion }[] = [];
    for (const side of [-1, 1]) for (const arm of [false, true]) {
      const target = new THREE.Vector3(side * (arm ? .2 : .12), arm ? 1.5 : .98, 0);
      const candidates = bones.filter(bone => normalized(bone).x * side > .03 && bone.children.some(child => (child as THREE.Bone).isBone && normalized(child).distanceTo(normalized(bone)) > .18));
      candidates.sort((a, b) => normalized(a).distanceToSquared(target) - normalized(b).distanceToSquared(target));
      const bone = candidates[0];
      if (bone) {
        const parentRotation = bone.parent?.getWorldQuaternion(new THREE.Quaternion()) ?? new THREE.Quaternion();
        joints.push({ bone, side, arm, axis: new THREE.Vector3(1, 0, 0).applyQuaternion(parentRotation.invert()), previous: new THREE.Quaternion() });
      }
    }
    return { wrapper, mixer, action, joints, clips };
  }, [source]);
  const blend = useRef(0);
  const phase = useRef(0);
  const currentAction = useRef<THREE.AnimationAction | undefined>(undefined);
  useFrame(({ gl }, delta) => {
    const dt = Math.min(delta, .05);
    const state = playerAnimation(player.moving, player.sprint, player.crouch);
    blend.current = THREE.MathUtils.damp(blend.current, state.moving ? state.speed : 0, 9, dt);
    const clip = model.clips[hazmatPose(player.moving, player.sprint, player.crouch)];
    const next = clip ? model.mixer.clipAction(clip) : undefined;
    if (next !== currentAction.current) {
      (currentAction.current ?? model.action)?.fadeOut(.15);
      next?.reset().fadeIn(.15).play(); currentAction.current = next;
    }
    if (next) next.timeScale = player.moving ? state.speed : 1;
    gl.domElement.parentElement?.setAttribute("data-player-animation", state.mode);
    gl.domElement.parentElement?.setAttribute("data-hazmat-ready", "1");
    gl.domElement.parentElement?.setAttribute("data-hazmat-clip", clip?.name ?? "missing");
    gl.domElement.parentElement?.setAttribute("data-hazmat-animation-time", String(next?.time ?? 0));
    for (const joint of model.joints) joint.bone.quaternion.premultiply(joint.previous.clone().invert());
    model.mixer.update(dt);
    phase.current += dt * (player.sprint ? 12 : 8);
    // Crouch walking has real authored motion; augment only the frozen walk/run poses.
    const swing = player.crouch ? 0 : Math.sin(phase.current) * Math.min(blend.current, 1) * (player.sprint ? .6 : .38);
    for (const joint of model.joints) {
      joint.previous.setFromAxisAngle(joint.axis, swing * joint.side * (joint.arm ? -.7 : 1));
      joint.bone.quaternion.premultiply(joint.previous);
    }
  });
  useEffect(() => {
    // React's development remount cleans up the mixer; resume the authored clip on setup.
    model.action?.play();
    currentAction.current = undefined;
    return () => { model.mixer.stopAllAction(); currentAction.current = undefined; };
  }, [model]);
  return <group name="uploaded-animated-player" rotation-y={HAZMAT_FACING}><primitive object={model.wrapper} /></group>;
}

export function AnimatedCharacter({ player, running = false, monster }: { player?: Player; running?: boolean; monster?: Monster }) {
  return player ? <HazmatCharacter player={player} /> : <ClarkCharacter running={running} monster={monster} />;
}
