import {useEffect,useState,type RefObject} from 'react'

export function FullscreenButton({panel}:{panel:RefObject<HTMLDivElement|null>}){
  const [active,setActive]=useState(false)
  const [pending,setPending]=useState(false)
  const [error,setError]=useState('')
  useEffect(()=>{
    let wasActive=false
    const sync=()=>{
      const next=document.fullscreenElement===panel.current
      setActive(next)
      if(next||wasActive)panel.current?.focus({preventScroll:true})
      wasActive=next
    }
    sync()
    document.addEventListener('fullscreenchange',sync)
    return ()=>document.removeEventListener('fullscreenchange',sync)
  },[panel])
  async function toggle(){
    const target=panel.current
    if(!target)return
    setError('');setPending(true)
    try{
      if(document.fullscreenElement===target)await document.exitFullscreen()
      else await target.requestFullscreen()
      target.focus({preventScroll:true})
    }catch{setError('无法进入全屏，请检查浏览器的全屏权限。')}
    finally{setPending(false)}
  }
  return <>
    <button className="gameButton fullscreenButton" type="button" onClick={toggle}
      aria-pressed={active} disabled={pending||!document.fullscreenEnabled}
      title={document.fullscreenEnabled?'Esc 可退出全屏':'此浏览器不支持全屏'}>
      {active?'退出全屏':'全屏'}
    </button>
    {error&&<span className="fullscreenError" role="alert">{error}</span>}
  </>
}
