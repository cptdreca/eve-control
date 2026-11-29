import {LIGHT_YEAR,type System} from './jump-plan.ts';
export type Plane='xz'|'xy'|'yz';
export function projectRoute(systems:System[],plane:Plane='xz'){
 const [a,b]=plane.split('') as ('x'|'y'|'z')[];
 const points=systems.map(s=>({x:s.position[a]/LIGHT_YEAR,y:s.position[b]/LIGHT_YEAR}));
 if(!points.length)return [];
 const minX=Math.min(...points.map(p=>p.x)),maxX=Math.max(...points.map(p=>p.x)),minY=Math.min(...points.map(p=>p.y)),maxY=Math.max(...points.map(p=>p.y));
 const scale=Math.min(760/Math.max(maxX-minX,1),340/Math.max(maxY-minY,1));
 return points.map(p=>({x:450+(p.x-(minX+maxX)/2)*scale,y:240-(p.y-(minY+maxY)/2)*scale}));
}
