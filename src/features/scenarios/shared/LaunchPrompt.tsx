type PromptProps={title:string;keys:string[];onStart:()=>void}

export function LaunchPrompt({title,keys,onStart}:PromptProps){
  return <div className="launchPrompt">
    <button type="button" className="launchButton" onClick={onStart} aria-label={'启动实验 · '+title}>
      <svg viewBox="0 0 14 16" width="12" height="14" aria-hidden="true"><path fill="currentColor" d="M1 1L13 8 1 15Z"/></svg>
      启动实验
    </button>
    <div className="launchKeys">{keys.map(key=><span key={key}>{key}</span>)}</div>
  </div>
}
