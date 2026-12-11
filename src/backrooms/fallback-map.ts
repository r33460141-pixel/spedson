import { MAP_CEILING, MAP_FLOORS, MAP_WALLS } from "./map-data";

// The extracted faces are already in world coordinates. Keep floor holes intact.
export function fallbackMapFaces() {
  const walls: number[] = [], floor: number[] = [], ceiling: number[] = [];
  for (const [x1, y1, z1, x2, y2, z2] of MAP_WALLS) {
    if (y2 - y1 < .1) continue;
    walls.push(x1,y1,z1, x2,y1,z2, x2,y2,z2, x1,y1,z1, x2,y2,z2, x1,y2,z1);
  }
  for (const [ax, az, bx, bz, cx, cz] of MAP_FLOORS) {
    floor.push(ax,0,az, bx,0,bz, cx,0,cz);
    ceiling.push(ax,MAP_CEILING,az, bx,MAP_CEILING,bz, cx,MAP_CEILING,cz);
  }
  return { walls, floor, ceiling };
}