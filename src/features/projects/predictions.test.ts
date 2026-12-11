import {describe,it,expect} from 'vitest'
import {evaluate,parsePredictions} from './predictions'

const header='dataset,subject,trial_id,true_class,predicted_class,p_left_hand,p_right_hand\r\n'
describe('project prediction import',()=>{
 it('reads BOM and quoted cells, filters other datasets and calculates errors',()=>{
  const rows=parsePredictions('\uFEFF'+header+'bciciv2a,S01,1,left_hand,left_hand,1,0\r\n"bciciv2b",S01,1,left_hand,right_hand,0.1,0.9\r\nbciciv2b,S01,2,right_hand,right_hand,0.2,0.8')
  expect(rows).toHaveLength(2)
  expect(evaluate(rows)).toEqual({matrix:[[0,1],[0,1]],correct:1,total:2,accuracy:.5})
 })
 it('rejects duplicate trial identifiers instead of counting them twice',()=>{
  const row='bciciv2b,S01,1,left_hand,left_hand,1,0\n'
  expect(()=>parsePredictions(header+row+row)).toThrow('不重复')
 })
 it.each([
  'bciciv2b,S02,1,left_hand,left_hand,1,0',
  'bciciv2b,S01,1,feet,left_hand,1,0',
  'bciciv2b,S01,1,left_hand,right_hand,0,NaN',
  'bciciv2b,S01,1,left_hand,right_hand,0,2',
  'bciciv2b,S01,1,left_hand,right_hand,0',
 ])('rejects incompatible input %s',row=>expect(()=>parsePredictions(header+row)).toThrow())
 it('requires target dataset rows',()=>expect(()=>parsePredictions(header)).toThrow('没有 bciciv2b'))
})
