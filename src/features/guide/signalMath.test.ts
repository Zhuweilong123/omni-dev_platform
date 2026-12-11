import {describe,it,expect} from 'vitest'
import {addArtifact,parseSignalCsv,spectrum} from './signalMath'
const signal=Array.from({length:250},(_,i)=>Math.sin(2*Math.PI*10*i/250))
const peak=(values:number[])=>spectrum(values,250).reduce((a,b)=>a.power>b.power?a:b).frequency
describe('beginner signal experiment',()=>{
 it('controls artifact amplitude continuously',()=>{for(const mode of ['mains','drift','clip'] as const)expect(addArtifact(signal,250,mode,0)).toEqual(signal);expect(peak(addArtifact(signal,250,'mains',.5))).toBe(10);expect(peak(addArtifact(signal,250,'mains',1))).toBe(50)})
 it('finds a 10 Hz sine and its expected DFT power',()=>{expect(peak(signal)).toBe(10);expect(spectrum(signal,250)[9].power).toBeCloseTo(.25)})
 it('finds injected mains and drift without changing source samples',()=>{const original=[...signal];expect(peak(addArtifact(signal,250,'mains'))).toBe(50);expect(peak(addArtifact(signal,250,'drift'))).toBe(2);expect(signal).toEqual(original)})
 it('limits clipping and introduces a third harmonic',()=>{const clipped=addArtifact(signal,250,'clip');expect(Math.max(...clipped)).toBeCloseTo(.45);expect(Math.min(...clipped)).toBeCloseTo(-.45);expect(spectrum(clipped,250)[29].power).toBeGreaterThan(.001)})
 it('rejects blank cells and inconsistent sampling times',()=>{const csv='time_s,O1,Oz,O2\n'+signal.map((v,i)=>`${i/250},${v},${v},${v}`).join('\n');expect(parseSignalCsv(csv)).toHaveLength(250);expect(()=>parseSignalCsv(csv.replace('0,0,0,0','0,,0,0'))).toThrow();expect(()=>parseSignalCsv(csv.replace('0.004,','0.005,'))).toThrow()})
})
