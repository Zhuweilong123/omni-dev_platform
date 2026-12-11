// Smooth relative to the car, so lap wrapping never produces a camera sweep.
export function createChaseRig(){
  let yaw=0, distance=8.1, initialized=false
  return {
    update(heading:number,pace:number,dt:number,reset=false){
      const desiredDistance=8.1+pace*.8
      if(reset||!initialized){yaw=heading;distance=desiredDistance;initialized=true}
      const delta=Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw))
      yaw+=delta*(1-Math.exp(-5*Math.max(0,dt)))
      distance+=(desiredDistance-distance)*(1-Math.exp(-3*Math.max(0,dt)))
      const sin=Math.sin(yaw), cos=Math.cos(yaw)
      return {x:sin*distance,z:-cos*distance,lookX:-sin*5,lookZ:cos*5}
    }
  }
}
