/** Idle-state cover for a scenario stage: one clear call to action plus the controls. */
export function LaunchOverlay({title,hint,keys,onStart}:{
  title:string;hint:string;keys:string[];onStart:()=>void
}){
  return <div className="launchOverlay" role="group" aria-label={title+' 启动'}>
    <div className="launchCard">
      <span className="launchEyebrow"><i aria-hidden="true"/>SYSTEM READY</span>
      <h3>{title}</h3>
      <p>{hint}</p>
      <button type="button" className="launchButton" onClick={onStart}>
        <span aria-hidden="true">▶</span>启动实验
      </button>
      <ul className="launchKeys" aria-label="操作方式">{keys.map(key=><li key={key}>{key}</li>)}</ul>
    </div>
  </div>
}
