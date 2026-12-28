import {describe,it,expect} from 'vitest'
import {buyerRouteUrl,decodeRoadRoute} from './buyerRoadRoute'
const now=1700000000000
const rider={lat:-6.1,lng:39.1,ts:now-1000}
const pickup={lat:-6.2,lng:39.2},dropoff={lat:-6.3,lng:39.3}
const configured='https://routing.example.test'
describe('buyer authorized road route',()=>{
 it('routes a fresh rider to pickup before collection and dropoff after collection',()=>{
  expect(buyerRouteUrl(rider,'to_pickup',pickup,dropoff,now,configured)).toContain('39.1,-6.1;39.2,-6.2')
  expect(buyerRouteUrl(rider,'to_delivery',pickup,dropoff,now,configured)).toContain('39.1,-6.1;39.3,-6.3')
 })
 it('never requests stale, future, no-destination, unconfigured or public demo routes',()=>{
  expect(buyerRouteUrl({...rider,ts:now-120000},'to_pickup',pickup,dropoff,now,configured)).toBeNull()
  expect(buyerRouteUrl({...rider,ts:now+1},'to_pickup',pickup,dropoff,now,configured)).toBeNull()
  expect(buyerRouteUrl(rider,'to_delivery',pickup,null,now,configured)).toBeNull()
  expect(buyerRouteUrl(rider,'to_delivery',pickup,dropoff,now,'')).toBeNull()
  expect(buyerRouteUrl(rider,'to_pickup',pickup,dropoff,now,'https://router.project-osrm.org')).toBeNull()
 })
 it('accepts only genuine validated numeric duration and route geometry',()=>{
  const route={code:'Ok',routes:[{duration:75,distance:320,geometry:{type:'LineString',coordinates:[[39.1,-6.1],[39.2,-6.2]]}}]}
  expect(decodeRoadRoute(route)).toEqual({durationSeconds:75,distanceMeters:320,points:[rider,pickup].map(({lat,lng})=>({lat,lng}))})
  expect(decodeRoadRoute({...route,routes:[{...route.routes[0],duration:'75'}]})).toBeNull()
  expect(decodeRoadRoute({...route,routes:[{...route.routes[0],geometry:{type:'LineString',coordinates:[[39,-6],[190,2]]}}]})).toBeNull()
  expect(decodeRoadRoute({code:'NoRoute'})).toBeNull()
 })
})
