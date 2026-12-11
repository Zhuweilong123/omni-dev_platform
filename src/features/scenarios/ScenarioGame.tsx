import {MazeGame} from './maze/MazeGame'
import {RaceGame} from './race/RaceGame'
import {SpellerGame} from './speller/SpellerGame'

const games = new Map([
  ['maze', MazeGame],
  ['race', RaceGame],
  ['speller', SpellerGame],
])

export function ScenarioGame({id}:{id:string}){
  const Game=games.get(id)
  return Game ? <Game/> : null
}
