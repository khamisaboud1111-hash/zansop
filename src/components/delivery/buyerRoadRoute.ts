import { coordinate,routeRequestUrl,type Coordinate,type DeliveryLeg } from '@/components/rider/navigation'
export type RoadRoute={ points:Coordinate[]; durationSeconds:number; distanceMeters:number }
export function buyerRouteUrl(rider: (Coordinate & {ts?:number})|null|undefined,leg:DeliveryLeg|undefined,pickup:Coordinate,dropoff:Coordinate|null,now=Date.now(),origin?:string):string|null{
 if(!rider||!leg||typeof rider.ts!=='number'||!Number.isFinite(rider.ts)||rider.ts>now||now-rider.ts>=120000)return null
 const start=coordinate(rider.lat,rider.lng),destination=leg==='to_pickup'?pickup:dropoff
 const end=destination?coordinate(destination.lat,destination.lng):null
 return start&&end?routeRequestUrl(start,end,origin):null
}
export function decodeRoadRoute(input:unknown):RoadRoute|null{
 if(!input||typeof input!=='object')return null
 const body=input as {code?:unknown;routes?:Array<{duration?:unknown;distance?:unknown;geometry?:{coordinates?:unknown[];type?:string}}> }
 const route=Array.isArray(body.routes)?body.routes[0]:undefined
 if(body.code!=='Ok'||!route||typeof route.duration!=='number'||!Number.isFinite(route.duration)||route.duration<0||typeof route.distance!=='number'||!Number.isFinite(route.distance)||route.distance<0||route.geometry?.type!=='LineString'||!Array.isArray(route.geometry.coordinates)||route.geometry.coordinates.length<2||route.geometry.coordinates.length>10000)return null
 const points=route.geometry.coordinates.map(raw=>Array.isArray(raw)?coordinate(raw[1],raw[0]):null)
 return points.every(Boolean)?{points:points as Coordinate[],durationSeconds:route.duration,distanceMeters:route.distance}:null
}
