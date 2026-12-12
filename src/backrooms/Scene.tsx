import { getLevel } from "./rules";
import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useMemo, useEffect, useRef } from "react";
import * as THREE from "three";
import { useGLTF, useAnimations } from "@react-three/drei";
import { SkeletonUtils } from "three-stdlib";
import { SIZE, WALL_H } from "@/game/maze";
import { LEVELS, usesCaptainClark, lightState, phaseAt, stepSession, nearby, nearThing, visibleProp, dropPose, type Prop, type Session, type Controls, type Player } from "./rules";
import { colorToken, makeMaterials, type Materials } from "./materials";
import entityModel from "@/assets/models/entity-upload.glb.asset.json";
import clarkRunningAsset from "@/assets/models/clark-running-upload.glb.asset.json";
import playerAsset from "@/assets/models/hazmat-upload.usdz.asset.json";
import mapAsset from "@/assets/models/lobby-upload.glb.asset.json";
import pistolAsset from "@/assets/models/pistol-upload.glb.asset.json";
import fistsAsset from "@/assets/models/fists-upload.glb.asset.json";
import { AnimatedCharacter } from "./AnimatedCharacter";
import { HazmatAvatar, ImportedMap } from "./UploadedModels";
import { Viewmodel, DroppedPistol } from "./Viewmodel";
import { MAP_LADDER, MAP_EXIT, VENT_FLOOR } from "./uploaded-map";
import { gameSound } from "./sound";
import { ModelBoundary } from "./ModelBoundary";
import { FallbackMap } from "./FallbackMap";
import { UploadedDesk, UploadedProp, deskAsset, keyAsset } from "./FurnitureModels";
import { AmmoModel, ammoAsset } from "./AmmoModel";
import { RenderBudget } from "@/game/RenderBudget";
import { NearbyLights } from "./NearbyLights";
import { lightsLit } from "@/game/render-performance";

function FallbackCharacter({ monster = false }: { monster?: boolean }) {
  return <mesh position={[0, monster ? 1.2 : .98, 0]}>
    <capsuleGeometry args={[.3, monster ? 1.8 : 1.35, 4, 8]} />
    <meshStandardMaterial color={colorToken(monster ? "entity" : "suit")} />
  </mesh>;
}

function MonsterModel({ url }: { url: string }) {
  const { scene, animations } = useGLTF(url);
  const clone = useMemo(() => {
    const c = SkeletonUtils.clone(scene) as THREE.Group;
    const box = new THREE.Box3().setFromObject(c), size = box.getSize(new THREE.Vector3());
    c.scale.setScalar(2.4 / Math.max(size.x, size.y, size.z));
    const fit = new THREE.Box3().setFromObject(c), center = fit.getCenter(new THREE.Vector3());
    c.position.set(-center.x, -fit.min.y, -center.z);
    c.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.castShadow = true;
      if (url === entityModel.url && o.material instanceof THREE.MeshStandardMaterial) {
        const material = o.material.clone();
        if (material.name === "material_0") { material.emissive.copy(colorToken("light")); material.emissiveMap = material.map; material.emissiveIntensity = .85; }
        o.material = material;
      }
    });
    return c;
  }, [scene]);
  const { actions, names } = useAnimations(animations, clone);
  useEffect(() => {
    const clip = names.includes("run") ? "run" : names[0], action = clip ? actions[clip] : undefined;
    if (action) action.reset().setEffectiveTimeScale(1).fadeIn(0.3).play();
    return () => { action?.fadeOut(0.3); };
  }, [actions, names]);
  return <primitive object={clone} />;
}

export interface Live { session: Session; controls: Controls; pitch: number; paused: boolean; use: boolean; touchX: number; touchY: number; shot?: number; punch?: number; inspect?: number; aiming?: boolean; unarmed?: boolean }
function Architecture({ s, mats, revision }: { s: Session; mats: Materials; revision: number }) {
  const walls = useRef<THREE.InstancedMesh>(null), floors = useRef<THREE.InstancedMesh>(null), ceilings = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4();
    for (const [ref, kind] of [[walls, "wall"], [floors, "floor"], [ceilings, "ceiling"]] as const) {
      const mesh = ref.current; if (!mesh) continue; let count = 0;
      for (let y = -1; y <= WALL_H; y++) for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) {
        if (!s.vox.get(x, y, z)) continue;
        if (kind === "floor" ? y !== -1 : kind === "ceiling" ? y !== WALL_H || s.vox.outdoor : y < 0 || y === WALL_H) continue;
        if (kind === "wall" && !s.vox.exposed(x, y, z)) continue;
        matrix.makeTranslation(x + .5, y + .5, z + .5); mesh.setMatrixAt(count++, matrix);
      }
      mesh.count = count; mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere();
    }
  }, [s, revision]);
  return <group>
    <instancedMesh ref={walls} args={[undefined, mats.wall, 5000]}><boxGeometry /></instancedMesh>
    <instancedMesh ref={floors} args={[undefined, mats.floor, 2000]}><boxGeometry /></instancedMesh>
    {!s.vox.outdoor && <instancedMesh ref={ceilings} args={[undefined, mats.ceiling, 2000]}><boxGeometry /></instancedMesh>}
  </group>;
}
function Box({ at, size, material }: { at: [number, number, number]; size: [number, number, number]; material: THREE.Material }) {
  return <mesh position={at} material={material}><boxGeometry args={size} /></mesh>;
}

function RemotePlayer({ player }: { player: Player }) {
  const group = useRef<THREE.Group>(null);
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, delta) => {
    if (!group.current) return;
    const blend = 1 - Math.exp(-delta * 14);
    group.current.position.lerp(target.set(player.x, player.y, player.z), blend);
    group.current.rotation.y = player.yaw; group.current.visible = player.alive;
  });
  return <group ref={group} position={[player.x, player.y, player.z]} visible={player.alive}><ModelBoundary assetUrl={playerAsset.url} fallback={<FallbackCharacter />}><Suspense fallback={<FallbackCharacter />}><HazmatAvatar player={player} /></Suspense></ModelBoundary></group>;
}

function DroppedItem({ s, p, mats }: { s: Session; p: Prop; mats: Materials }) {
  const group = useRef<THREE.Group>(null);
  useFrame(() => { const pose = dropPose(s, p); group.current?.position.set(pose.x, pose.y, pose.z); });
  return <group ref={group} position={[p.x, p.y, p.z]}>
    {p.kind === "gun" ? <ModelBoundary assetUrl={pistolAsset.url} fallback={<Box at={[0, 0, 0]} size={[.25, .08, .12]} material={mats.metal} />}><Suspense fallback={null}><DroppedPistol /></Suspense></ModelBoundary> : p.kind === "ammo" ? <ModelBoundary assetUrl={ammoAsset.url} fallback={null}><Suspense fallback={null}><AmmoModel /></Suspense></ModelBoundary> : <mesh material={mats.metal}><cylinderGeometry args={[.065, .065, .24, 8]} /></mesh>}
  </group>;
}
// Interactions re-render in place: remounting would rebuild every prop model and blank it for a frame.
function Props({ s, mats }: { s: Session; mats: Materials }) {
  const level = getLevel(s.index);
  return <group>
    {s.index === 0 && <>
      <group position={[MAP_LADDER.x, VENT_FLOOR, (MAP_LADDER.z + MAP_EXIT.z) / 2]}>
        <Box at={[0, -.1, 0]} size={[2.2, .2, 10]} material={mats.metal} />
        {[-1, 1].map((side) => <Box key={side} at={[side * 1.2, 1.1, 0]} size={[.2, 2.2, 10]} material={mats.metal} />)}
        <Box at={[0, 2.28, 0]} size={[2.6, .15, 10]} material={mats.metal} />
        {[0, 2, 4, 6].map((z) => <Box key={z} at={[0, 2.16, z - 3]} size={[2, .03, .15]} material={mats.light} />)}
      </group>
    </>}
    {s.props.filter((p) => visibleProp(s, p)).map((p) => p.kind === "gun" || p.kind === "ammo" ? <DroppedItem key={p.id} s={s} p={p} mats={mats} /> : <group key={p.id} position={[p.x, p.y, p.z]}>
      {p.kind === "objective" && (s.index === 0 ? <>
        <ModelBoundary assetUrl={keyAsset.url} fallback={null}><Suspense fallback={null}><UploadedProp kind="key" /></Suspense></ModelBoundary>
      </> : <><Box at={[0, 0, 0]} size={[.55, .65, .16]} material={mats.metal} /><Box at={[0, .06, .1]} size={[.3, .35, .06]} material={mats.key} /></>)}
      {p.kind === "rung" && <Box at={[0, 0, 0]} size={[.75, .09, .09]} material={mats.wood} />}
      {p.kind === "ladder" && <>
        <Box at={[-.45, 1.7, 0]} size={[.09, 3.4, .12]} material={mats.wood} /><Box at={[.45, 1.7, 0]} size={[.09, 3.4, .12]} material={mats.wood} />
        {Array.from({ length: s.repaired ? 9 : 4 }, (_, i) => <Box key={i} at={[0, .25 + i * (s.repaired ? .35 : .75), 0]} size={[.9, .08, .12]} material={mats.wood} />)}
      </>}
      {p.kind === "exit" && <>
        {s.index !== 0 && <Box at={[0, 1.15, .25]} size={[1.7, 2.3, .18]} material={mats.metal} />}
        <Box at={[0, 2.45, .12]} size={[1.5, .22, .07]} material={s.index === 0 ? mats.ceiling : mats.exit} />
      </>}
    </group>)}
    {s.desks.map(({ x, z }, i) => <group key={`desk-${i}`} position={[x, 0, z]}>
      <ModelBoundary assetUrl={deskAsset.url} fallback={null}><Suspense fallback={null}><UploadedDesk open={s.opened.includes(`drawer-${i}`)} /></Suspense></ModelBoundary>
    </group>)}
    {level.theme === "pools" && ([[12, 6], [20, 16], [13, 26]] as const).map(([x, z], i) => <Box key={i} at={[x, .015, z]} size={[7, .025, 5]} material={mats.water} />)}
    {["pipes", "electrical"].includes(level.theme) && [5, 15, 26].map((z) => <group key={z} position={[0, 0, z]}>
      <mesh position={[19, 3.7, 0]} rotation-z={Math.PI / 2} material={mats.metal}><cylinderGeometry args={[.22, .22, 34, 10]} /></mesh>
    </group>)}
    {level.theme === "hills" && ([[5, 12], [25, 15], [8, 29]] as const).map(([x, z], i) => <group key={i} position={[x, 0, z]}>
      <Box at={[0, 1.5, 0]} size={[4, 3, 4]} material={mats.wall} />
      <mesh position={[0, 3.5, 0]} rotation-y={Math.PI / 4} material={mats.wood}><coneGeometry args={[3.5, 2, 4]} /></mesh>
      <Box at={[0, .9, 2.01]} size={[.8, 1.8, .06]} material={mats.metal} />
    </group>)}
  </group>;
}

function Scene({ live, revision, onInteraction, onEnd }: { live: Live; revision: number; onInteraction: () => void; onEnd: () => void }) {
  const s = live.session, level = getLevel(s.index), mats = useMemo(() => makeMaterials(level.theme), [level.theme]);
  const entity = useRef<THREE.Group>(null), hand = useRef<THREE.Group>(null), lamps = useRef<THREE.Group>(null);
  const ambient = useRef<THREE.AmbientLight>(null), ready = useRef(false), ended = useRef(false), prompt = useRef("");
  const glReady = useRef<HTMLElement | null>(null);
  const soundState = useRef({ grounded: true, nextStep: 0 });
  const eyeHeight = useRef(live.controls.crouch ? .85 : 1.55);
  const deathPrepared = useRef(false);
  useFrame(({ gl, scene }) => {
    glReady.current = gl.domElement.parentElement;
    if (import.meta.env.DEV) { const view = window as unknown as { __backroomsView?: { scene: THREE.Scene; gl: THREE.WebGLRenderer } }; if (view.__backroomsView?.scene !== scene) view.__backroomsView = { scene, gl: gl as THREE.WebGLRenderer }; }
    if (!ready.current && s.index !== 0) { gl.domElement.parentElement?.setAttribute("data-scene-ready", "1"); ready.current = true; }
  }, -2);
  useFrame(({ camera }, delta) => {
    if (!live.paused) {
      stepSession(s, live.controls, delta);
      const moving = Math.hypot(s.body.vx ?? 0, s.body.vz ?? 0) > .5;
      if (soundState.current.grounded && !s.body.grounded && (s.body.vy ?? 0) > 0) gameSound("jump");
      if (!soundState.current.grounded && s.body.grounded) gameSound("land");
      if (s.body.grounded && moving && s.elapsed > soundState.current.nextStep) { gameSound(s.climbed ? "vent" : "step"); soundState.current.nextStep = s.elapsed + (live.controls.sprint ? .3 : .48); }
      soundState.current.grounded = s.body.grounded;
      if (live.use) { live.use = false; onInteraction(); }
      if ((s.dead || s.complete) && !ended.current) { ended.current = true; onEnd(); }
    }
    const bob = live.controls.forward || live.controls.strafe ? Math.sin(s.elapsed * (live.controls.sprint ? 14 : 9)) * .04 : 0;
    eyeHeight.current += ((live.controls.crouch ? .85 : 1.55) - eyeHeight.current) * (1 - Math.exp(-12 * Math.min(delta, .05)));
    // Keep gait motion in the hands, not the player's entire view.
    camera.rotation.order = "YXZ"; camera.position.set(s.body.x, s.body.y + eyeHeight.current, s.body.z);
    camera.rotation.set(live.pitch, live.controls.yaw, 0, "YXZ");
    if (hand.current) { hand.current.position.copy(camera.position); hand.current.quaternion.copy(camera.quaternion); hand.current.rotateZ(bob * .6); }
    const lit = lightsLit(lightState(s.elapsed), s.elapsed);
    if (entity.current) { entity.current.visible = s.monster.active; entity.current.position.set(s.monster.x, 0, s.monster.z); entity.current.rotation.y = usesCaptainClark(s) ? s.monster.yaw : Math.PI + Math.atan2(s.body.x - s.monster.x, s.body.z - s.monster.z); }
    if (lamps.current) lamps.current.visible = lit;
    if (ambient.current) ambient.current.intensity = lit ? .55 : .1;
    if (s.dead && entity.current) {
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      entity.current.visible = true;
      entity.current.position.copy(camera.position).addScaledVector(forward, 1.5); entity.current.position.y -= 1.65;
      entity.current.rotation.y = (usesCaptainClark(s) ? 0 : Math.PI) + Math.atan2(camera.position.x - entity.current.position.x, camera.position.z - entity.current.position.z);
      if (hand.current) hand.current.visible = false;
      if (!deathPrepared.current) {
        entity.current.traverse(o => { if (o instanceof THREE.Mesh) { o.frustumCulled = false; o.renderOrder = 101; const materials = Array.isArray(o.material) ? o.material : [o.material]; for (const m of materials) { m.depthTest = false; m.depthWrite = false; if (m.name === "material_0") o.renderOrder = 102; } } });
        deathPrepared.current = true;
      }
      glReady.current?.setAttribute("data-death-ready", "1");
    }
    const p = nearby(s), thing = nearThing(s);
    const text = p ? p.kind === "exit" ? s.index === 0 ? "Vent exit" : "Q · Exit" : p.kind === "ladder" ? s.repaired ? "Q · Climb ladder" : "Q · Repair ladder" : `Q · ${p.kind === "rung" ? "Ladder rung" : p.kind === "ammo" ? "Ammo" : p.kind === "gun" ? "Pistol" : level.item}` : thing ? s.opened.includes(`drawer-${thing.i}`) ? "Open drawer" : "Q · Open drawer" : "";
    if (text !== prompt.current) { prompt.current = text; const el = document.getElementById("backrooms-prompt"); if (el) el.textContent = text; }
  });
  const clark = usesCaptainClark(s), disguised = !s.dead && !!s.monster.disguise && phaseAt(s.elapsed) >= 5;
  const mimicPlayer: Player = { ...s.me, id: "mimic", name: s.monster.disguise ?? "Explorer", x: 0, y: 0, z: 0, yaw: 0, moving: s.monster.state === "hunt", sprint: true, hide: null, alive: true, crouch: false };
  return <>
    <color attach="background" args={[colorToken(level.theme === "hills" ? "sky" : "fog")]} />
    <fog attach="fog" args={[colorToken(level.theme === "hills" ? "sky" : "fog"), 15, level.theme === "hills" ? 60 : 43]} />
    <ambientLight ref={ambient} intensity={.55} /><hemisphereLight args={[colorToken("light"), colorToken("metal"), .6]} />
    <directionalLight position={[10, 20, 5]} intensity={level.theme === "hills" ? 2 : .3} />
    {s.index === 0 ? <ModelBoundary assetUrl={mapAsset.url} fallback={<FallbackMap session={s} mats={mats} />}><Suspense fallback={<FallbackMap session={s} mats={mats} />}><ImportedMap session={s} /></Suspense></ModelBoundary> : <Architecture s={s} mats={mats} revision={revision} />}
    <Props s={s} mats={mats} />
    {s.others.map((player) => <RemotePlayer key={player.id} player={player} />)}
    <group ref={lamps}>
      {[5, 16, 27, 34].flatMap((z) => [7, 27].map((x) => <group key={`${x},${z}`} position={[x, 4.85, z]}>
        <Box at={[0, 0, 0]} size={[2.4, .08, .55]} material={mats.metal} /><Box at={[0, -.055, 0]} size={[2.1, .035, .35]} material={mats.light} />
      </group>))}
    </group>
    <NearbyLights session={s} alarm={level.theme === "run"} />
    <group ref={entity} visible={false}>
      <ModelBoundary assetUrl={disguised ? playerAsset.url : clark ? clarkRunningAsset.url : entityModel.url} fallback={<FallbackCharacter monster />}>
      {disguised ? <Suspense fallback={null}><HazmatAvatar player={mimicPlayer} /></Suspense> : clark ? <Suspense fallback={null}><AnimatedCharacter monster={s.monster} /></Suspense> : <Suspense fallback={null}><MonsterModel url={entityModel.url} /></Suspense>}
      </ModelBoundary>
    </group>
    <group ref={hand}>
      <ModelBoundary assetUrl={s.inv.gun && !live.unarmed ? pistolAsset.url : fistsAsset.url} fallback={null}><Suspense fallback={null}><Viewmodel live={live} /></Suspense></ModelBoundary>
      <spotLight position={[0, 0, 0]} target-position={[0, 0, -8]} angle={.7} penumbra={.8} intensity={12} distance={15} />
    </group>
  </>;
}
export function BackroomsCanvas(props: { live: Live; revision: number; onInteraction: () => void; onEnd: () => void }) {
  return <Canvas dpr={1} camera={{ fov: 75, near: .05, far: 100 }} gl={{ antialias: false, powerPreference: "high-performance" }}><RenderBudget /><Scene key={props.live.session.index + ":" + props.live.session.seed} {...props} /></Canvas>;
}
