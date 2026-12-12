(() => {
  const root = document.querySelector('#root')
  const page = document.documentElement
  const enter = page.requestFullscreen || page.webkitRequestFullscreen
  const exit = document.exitFullscreen || document.webkitExitFullscreen
  if (!root || !enter || !exit) return

  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'portalFullscreen'
  button.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path/></svg><span></span>'
  const active = () => (document.fullscreenElement || document.webkitFullscreenElement) === page
  function sync() {
    const full = active()
    const label = full ? '退出全屏' : '全屏'
    button.title = full ? '退出全屏 (Esc)' : '进入全屏'
    button.setAttribute('aria-label', label)
    button.querySelector('span').textContent = label
    button.querySelector('path').setAttribute('d', full
      ? 'M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5'
      : 'M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5')
  }
  const notice = document.createElement('div')
  notice.className = 'portalFullscreenNotice'
  notice.setAttribute('role', 'alert')
  let timer
  function showError() {
    notice.textContent = '无法切换全屏，请检查浏览器的全屏权限'
    document.body.append(notice)
    clearTimeout(timer)
    timer = setTimeout(() => notice.remove(), 3500)
  }
  button.onclick = async () => {
    notice.remove()
    try {
      if (active()) await exit.call(document)
      else await enter.call(page)
    } catch {
      showError()
    }
  }
  for (const prefix of ['', 'webkit']) {
    document.addEventListener(prefix + 'fullscreenchange', sync)
    page.addEventListener(prefix + 'fullscreenerror', showError)
  }
  // Routes replace the top-level header. Keep one control across both layouts.
  function mount() {
    const header = root.querySelector('.portalHeader, .avTop')
    if (header && button.parentNode !== header) header.append(button)
  }
  sync()
  mount()
  new MutationObserver(mount).observe(root, {childList: true})
})()
