export type Prediction = {trial:number; actual:'left_hand'|'right_hand'; predicted:'left_hand'|'right_hand'; confidence:number|null}

function csvRows(text:string):string[][] {
 const rows:string[][]=[]
 let row:string[]=[],cell='',quoted=false
 for(let i=0;i<text.length;i++){
  const char=text[i]
  if(char==='"'){
   if(quoted&&text[i+1]==='"'){cell+='"';i++}else quoted=!quoted
  }else if(!quoted&&(char===','||char==='\n'||char==='\r')){
   row.push(cell.trim());cell=''
   if(char!==','){
    if(row.some(Boolean))rows.push(row)
    row=[]
    if(char==='\r'&&text[i+1]==='\n')i++
   }
  }else cell+=char
 }
 if(quoted)throw Error('CSV 引号未闭合，请重新导出。')
 row.push(cell.trim())
 if(row.some(Boolean))rows.push(row)
 return rows
}

export function parsePredictions(text:string):Prediction[]{
 const [header,...lines]=csvRows(text.replace(/^\uFEFF/,''))
 const required=['dataset','subject','trial_id','true_class','predicted_class']
 if(!header||required.some(key=>!header.includes(key)))throw Error('需要 dataset、subject、trial_id、true_class、predicted_class 列，请导入 replay_predictions.csv。')
 if(new Set(header).size!==header.length)throw Error('CSV 包含重复列名。')
 const seen=new Set<number>(),results:Prediction[]=[]
 for(const cells of lines){
  if(cells.length!==header.length)throw Error('CSV 行的列数与表头不一致。')
  const get=(key:string)=>cells[header.indexOf(key)]
  if(get('dataset')!=='bciciv2b')continue
  if(get('subject')!=='S01')throw Error('本项目使用 S01 模型，请导入 subject 为 S01 的 IV-2b 结果。')
  const trial=Number(get('trial_id')),actual=get('true_class'),predicted=get('predicted_class')
  if(!Number.isSafeInteger(trial)||trial<1||seen.has(trial))throw Error('trial_id 必须为不重复的正整数。')
  if(!['left_hand','right_hand'].includes(actual)||!['left_hand','right_hand'].includes(predicted))throw Error('IV-2b 类别必须为 left_hand 或 right_hand。')
  const value=get('p_'+predicted)
  const confidence=value===undefined||value===''?null:Number(value)
  if(confidence!==null&&(!Number.isFinite(confidence)||confidence<0||confidence>1))throw Error('预测概率必须在 0 到 1 之间。')
  seen.add(trial)
  results.push({trial,actual:actual as Prediction['actual'],predicted:predicted as Prediction['predicted'],confidence})
 }
 if(!results.length)throw Error('文件中没有 bciciv2b 数据，请使用 --dataset bciciv2b 生成结果。')
 if(results.length>5000)throw Error('每次最多导入 5000 个试次。')
 return results
}

export function evaluate(rows:Prediction[]){
 const matrix=[[0,0],[0,0]]
 for(const row of rows)matrix[row.actual==='left_hand'?0:1][row.predicted==='left_hand'?0:1]++
 const correct=matrix[0][0]+matrix[1][1]
 return {matrix,correct,total:rows.length,accuracy:rows.length?correct/rows.length:0}
}
