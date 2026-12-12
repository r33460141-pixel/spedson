import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { lightsLit, nearestLampIndices } from "@/game/render-performance";
import { lightState, type Session } from "./rules";
import { colorToken } from "./materials";

const LAMPS = [5, 16, 27, 34].flatMap(z => [7, 27].map(x => ({ x, z })));

// Keep three shader slots mounted; changing light counts recompiles materials.
export function NearbyLights({ session, alarm }: { session: Session; alarm: boolean }) {
  const lights = useRef<(THREE.PointLight | null)[]>([]);
  const selection = useRef<number[]>([]);
  const nextCheck = useRef(0);
  const color = useMemo(() => colorToken(alarm ? "alarm" : "light"), [alarm]);
  useFrame(({ clock }) => {
    if (clock.elapsedTime >= nextCheck.current) {
      nextCheck.current = clock.elapsedTime + .25;
      const nearest = nearestLampIndices(LAMPS, session.body.x, session.body.z, 3);
      // Retain each selected lamp in its slot until it leaves the shortlist.
      const previous = selection.current;
      const unused = nearest.filter(index => !previous.includes(index));
      selection.current = [0, 1, 2].map(slot => {
        const index = previous[slot];
        return index !== undefined && nearest.includes(index) ? index : unused.shift() ?? nearest[slot] ?? 0;
      });
    }
    const lit = lightsLit(lightState(session.elapsed), session.elapsed);
    for (let slot = 0; slot < 3; slot++) {
      const light = lights.current[slot], index = selection.current[slot];
      const lamp = index === undefined ? undefined : LAMPS[index];
      if (!light || !lamp) continue;
      light.position.set(lamp.x, 4.35, lamp.z);
      light.intensity = lit ? 18 : 0;
    }
  });
  return <>{[0, 1, 2].map(slot => <pointLight key={slot} ref={light => { lights.current[slot] = light; }} color={color} intensity={0} distance={14} decay={2} />)}</>;
}