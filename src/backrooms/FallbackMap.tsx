import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { fallbackMapFaces } from "./fallback-map";
import { lightState, type Session } from "./rules";
import type { Materials } from "./materials";
import { lightsLit } from "@/game/render-performance";
import { useRef } from "react";

export function FallbackMap({ session, mats }: { session: Session; mats: Materials }) {
  const faces = useMemo(() => {
    const data = fallbackMapFaces();
    return (["walls", "floor", "ceiling"] as const).map(name => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(data[name], 3));
      geometry.computeVertexNormals(); geometry.computeBoundingSphere();
      const material = mats[name === "walls" ? "wall" : name].clone();
      material.side = THREE.DoubleSide;
      return { name, geometry, material, color: material.color.clone() };
    });
  }, [mats]);
  const lastLit = useRef<boolean | null>(null);
  useFrame(({ gl }) => {
    gl.domElement.parentElement?.setAttribute("data-scene-ready", "1");
    gl.domElement.parentElement?.setAttribute("data-map-fallback", "1");
    const state = lightState(session.elapsed);
    const lit = lightsLit(state, session.elapsed);
    if (lastLit.current === lit) return;
    lastLit.current = lit;
    for (const face of faces) face.material.color.copy(face.color).multiplyScalar(lit ? 1 : .08);
  });
  return <group name="recovered-lobby-faces">{faces.map(face => <mesh key={face.name} geometry={face.geometry} material={face.material} />)}</group>;
}