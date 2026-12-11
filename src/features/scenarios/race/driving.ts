import type {GameAction} from '../controls/control'

export const lapLength = 1200
export const roadHalfWidth = 4.8
const clamp = (n:number, min:number, max:number) => Math.min(max, Math.max(min,n))
const maxSpeed = 36
const maxLateralSpeed = 6
const curveSample = 5
const maxCurveSlip = .42
export const tapSteeringDuration = .05
const startingSpeed = 15
const shoulderSpeed = 8
export type SteeringDirection = 'left'|'right'
const laneChangeDuration = .8

function laneOffset(lane:SteeringDirection) {
  return (lane==='left'?-1:1)*roadHalfWidth/2
}

// World coordinates and distances are in metres. Both waves close at the lap line.
export function roadCenter(distance:number) {
  const phase = distance * 2 * Math.PI / lapLength
  return 18*Math.sin(3*phase) - 10*Math.sin(5*phase)
}

export function coneOffset(index:number) {
  return [-2.8,1.8,0,2.8,-1.5][index % 5]
}

export function newDrive(lane:SteeringDirection|null=null) {
  return {distance:0, x:lane?laneOffset(lane):0, lane, laneChange:null as {from:number;elapsed:number}|null,
    heading:0, curveSlip:0, speed:startingSpeed, cruise:startingSpeed, steer:0, input:0, target:0, pulse:0,
    hits:0, lastHit:-1, impact:0, offRoad:false}
}
export type Drive = ReturnType<typeof newDrive>

export function leaveLaneControl(car:Drive) {
  car.lane=null
  car.laneChange=null
}

export function selectLane(car:Drive, lane:SteeringDirection) {
  if(car.lane===lane)return false
  const from=car.x-roadCenter(car.distance)
  car.lane=lane
  car.laneChange=Math.abs(from-laneOffset(lane))>.01?{from,elapsed:0}:null
  car.curveSlip=0
  return true
}

export function controlCar(car:Drive, action:GameAction, pulseDuration=.14) {
  if(action==='left'||action==='right') {
    if(car.lane)return selectLane(car,action)
    car.target=action==='left'?-1:1
    car.pulse=pulseDuration
    return true
  }
  const previous=car.cruise
  if(action==='up'&&!car.offRoad) car.cruise=Math.min(car.cruise+2,maxSpeed)
  if(action==='down') car.cruise=Math.max(car.cruise-2,Math.min(car.cruise,shoulderSpeed))
  return previous!==car.cruise
}

export function drive(car:Drive, dt:number, held:SteeringDirection|null=null) {
  car.input=held==='left'?-1:held==='right'?1:car.pulse>0?car.target:0
  car.pulse=Math.max(0,car.pulse-dt)
  const response=car.input===0?23:16
  car.steer+=(car.input-car.steer)*(1-Math.exp(-response*dt))
  car.speed+=(car.cruise-car.speed)*(1-Math.exp(-1.6*dt))
  const previous=car.distance, previousX=car.x
  car.distance+=car.speed*dt
  const center=roadCenter(car.distance)
  if(car.lane){
    const destination=laneOffset(car.lane)
    const change=car.laneChange
    if(change){
      change.elapsed+=dt
      const progress=Math.min(1,change.elapsed/laneChangeDuration)
      const eased=progress*progress*(3-2*progress)
      car.x=center+change.from+(destination-change.from)*eased
      if(progress===1)car.laneChange=null
    }else car.x=center+destination
  }else{
    // Adapt JavaScript Racer's speed-scaled lateral control and curve force:
    // https://github.com/jakesgordon/javascript-racer/blob/master/v4.final.html
    const line=car.x-roadCenter(previous)-car.curveSlip
    const speedRatio=car.speed/maxSpeed
    const lateralSpeed=Math.min(2*roadHalfWidth*speedRatio,maxLateralSpeed)
    const bend=(roadCenter(car.distance-curveSample)+roadCenter(car.distance+curveSample)-2*center)/curveSample**2
    const slipTarget=clamp(-bend*speedRatio**2*150,-maxCurveSlip,maxCurveSlip)
    car.curveSlip+=(slipTarget-car.curveSlip)*(1-Math.exp(-5*dt))
    car.x=center+clamp(line+car.steer*lateralSpeed*dt,-7.8,7.8)+car.curveSlip
  }
  // Use actual displacement, including roadside constraints, for the visible yaw.
  if(dt>0) car.heading=Math.atan2(car.x-previousX,car.distance-previous)
  car.offRoad=Math.abs(car.x-center)>roadHalfWidth-.45
  // Keep the reduced target so rejoining the road doesn't trigger acceleration.
  if(car.offRoad) car.cruise=Math.min(car.cruise,car.speed,shoulderSpeed)
  car.impact=Math.max(0,car.impact-dt)
  const index=Math.floor(car.distance/80)
  if(index>0 && index*80>previous && Math.abs(car.x-center-coneOffset(index))<1.05) {
    car.lastHit=index
    car.hits++
    car.speed*=.58
    car.cruise=car.speed
    car.impact=.9
  }
}
