import {describe,expect,it} from 'vitest'
import {controlCar,coneOffset,drive,lapLength,leaveLaneControl,newDrive,roadCenter,roadHalfWidth,selectLane,tapSteeringDuration} from './driving'

const run=(car:ReturnType<typeof newDrive>,seconds:number,held:'left'|'right'|null=null,step=1/120)=>{
  for(let t=0;t<seconds;t+=step)drive(car,step,held)
}

describe('road geometry',()=>{
  it('closes the loop at the lap line',()=>{
    expect(roadCenter(lapLength)).toBeCloseTo(roadCenter(0),6)
    expect(roadCenter(lapLength*1.37)).toBeCloseTo(roadCenter(lapLength*.37),6)
  })
  it('cycles cone offsets every five markers',()=>{
    for(let i=0;i<5;i++)expect(coneOffset(i+5)).toBe(coneOffset(i))
  })
})

describe('speed commands',()=>{
  it('up raises cruise speed by 2 and caps it at 36',()=>{
    const car=newDrive()
    expect(controlCar(car,'up')).toBe(true)
    expect(car.cruise).toBe(17)
    car.cruise=35
    controlCar(car,'up')
    expect(car.cruise).toBe(36)
    expect(controlCar(car,'up')).toBe(false)
  })
  it('down lowers cruise by 2 but not below the shoulder speed',()=>{
    const car=newDrive()
    controlCar(car,'down')
    expect(car.cruise).toBe(13)
    car.cruise=9
    controlCar(car,'down')
    expect(car.cruise).toBe(8)
    expect(controlCar(car,'down')).toBe(false)
  })
  it('down never raises a cruise speed that is already below the shoulder speed',()=>{
    const car=newDrive()
    car.cruise=5
    controlCar(car,'down')
    expect(car.cruise).toBe(5)
  })
  it('ignores acceleration while off the road',()=>{
    const car=newDrive()
    car.offRoad=true
    expect(controlCar(car,'up')).toBe(false)
    expect(car.cruise).toBe(15)
  })
})

describe('steering',()=>{
  it('a tap sets a short steering pulse that expires',()=>{
    const car=newDrive()
    controlCar(car,'left',tapSteeringDuration)
    expect(car.target).toBe(-1)
    drive(car,1/120)
    expect(car.input).toBe(-1)
    run(car,.2)
    expect(car.pulse).toBe(0)
    drive(car,1/120)
    expect(car.input).toBe(0)
  })
  it('holding a direction steers that way and a left hold moves the car left of the centre line',()=>{
    const car=newDrive()
    run(car,.5,'left')
    expect(car.steer).toBeLessThan(0)
    expect(car.x-roadCenter(car.distance)).toBeLessThan(0)
  })
  it('lets the steering response decay back to zero after release',()=>{
    const car=newDrive()
    run(car,.5,'right')
    run(car,1.5)
    expect(Math.abs(car.steer)).toBeLessThan(.01)
  })
})

describe('lane control',()=>{
  it('starts in the chosen lane at the lane offset',()=>{
    expect(newDrive('left').x).toBeCloseTo(-roadHalfWidth/2)
    expect(newDrive('right').x).toBeCloseTo(roadHalfWidth/2)
    expect(newDrive().lane).toBeNull()
  })
  it('selecting the current lane is a no-op',()=>{
    const car=newDrive('right')
    expect(selectLane(car,'right')).toBe(false)
    expect(car.laneChange).toBeNull()
  })
  it('changes lane smoothly and then follows the new lane centre',()=>{
    const car=newDrive('right')
    expect(controlCar(car,'left')).toBe(true)
    expect(car.lane).toBe('left')
    expect(car.laneChange).not.toBeNull()
    run(car,1.2)
    expect(car.laneChange).toBeNull()
    expect(car.x-roadCenter(car.distance)).toBeCloseTo(-roadHalfWidth/2,5)
  })
  it('stays on the lane centre while driving through curves',()=>{
    const car=newDrive('left')
    for(let i=0;i<60;i++){
      run(car,1)
      expect(car.x-roadCenter(car.distance)).toBeCloseTo(-roadHalfWidth/2,5)
    }
  })
  it('leaving lane control returns to free steering',()=>{
    const car=newDrive('left')
    leaveLaneControl(car)
    expect(car.lane).toBeNull()
    controlCar(car,'right',tapSteeringDuration)
    expect(car.target).toBe(1)
  })
})

describe('road hazards',()=>{
  it('drives the car onto the shoulder and caps its speed',()=>{
    const car=newDrive()
    run(car,6,'right')
    expect(car.offRoad).toBe(true)
    expect(car.cruise).toBeLessThanOrEqual(8)
  })
  it('hitting a cone counts once and slows the car',()=>{
    const car=newDrive()
    car.distance=79.9
    car.x=roadCenter(80)+coneOffset(1)
    const before=car.speed
    drive(car,.1)
    expect(car.hits).toBe(1)
    expect(car.lastHit).toBe(1)
    expect(car.speed).toBeCloseTo(before*.58,0)
    expect(car.impact).toBeGreaterThan(0)
    drive(car,.01)
    expect(car.hits).toBe(1)
  })
  it('passes a cone without a hit when well clear of it',()=>{
    const car=newDrive()
    car.distance=79.9
    car.x=roadCenter(80)+coneOffset(1)+3
    drive(car,.1)
    expect(car.hits).toBe(0)
  })
})
