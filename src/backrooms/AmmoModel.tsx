import { useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { AMMO_TILT } from "./prop-details";
import ammoAsset from "@/assets/models/ammo-magazine.glb.asset.json";

export { ammoAsset };
export function AmmoModel() {
  const { scene } = useGLTF(ammoAsset.url);
  const model = useMemo(() => {
    const clone = scene.clone(true), holder = new THREE.Group();
    holder.add(clone); clone.rotation.z = AMMO_TILT; holder.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone), size = box.getSize(new THREE.Vector3());
    clone.position.copy(box.getCenter(new THREE.Vector3())).negate();
    holder.scale.setScalar(.24 / Math.max(size.x, size.y, size.z, .001));
    return holder;
  }, [scene]);
  return <primitive object={model} dispose={null} />;
}