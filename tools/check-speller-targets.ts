import assert from 'node:assert/strict'
import {targetAction,letterPages} from '../src/features/scenarios/speller/targets.ts'
const letters=[]
for(let page=0;page<3;page++)for(let target=1;target<=10;target++){
 const action=targetAction(target,page)
 if(typeof action==='object')letters.push(action.letter)
}
assert.equal(letters.join(''),'ABCDEFGHIJKLMNOPQRSTUVWXYZ')
for(let page=0;page<3;page++){
 assert.equal(targetAction(11,page),'delete')
 assert.equal(targetAction(12,page),undefined)
}
assert.equal(targetAction(7,2),undefined)
assert.equal(targetAction(0,0),undefined)
assert.equal(letterPages.length,3)
console.log('Passed: all 26 letters, backspace on every page, no input for page control/empty targets')
