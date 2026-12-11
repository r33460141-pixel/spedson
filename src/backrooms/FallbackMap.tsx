import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { fallbackMapFaces } from "./fallback-map";
import { lightState, type Session } from "./rules";
import type { Materials } from "./materials";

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
  useFrame(({ gl }) => {
    gl.domElement.parentElement?.setAttribute("data-scene-ready", "1");
    gl.domElement.parentElement?.setAttribute("data-map-fallback", "1");
    const state = lightState(session.elapsed);
    const lit = state === "on" || (state === "flicker" && Math.floor(session.elapsed * 14) % 2 === 0);
    for (const face of faces) face.material.color.copy(face.color).multiplyScalar(lit ? 1 : .08);
  });
  return <group name="recovered-lobby-faces">{faces.map(face => <mesh key={face.name} geometry={face.geometry} material={face.material} />)}</group>;
}