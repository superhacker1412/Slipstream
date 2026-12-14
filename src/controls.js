import {clamp,districts} from './drive.js'
export const weatherTypes=['Overcast','Rain','Storm']
export const defaults={cam:0,quality:'Auto',weather:'Overcast',exposure:1,blur:.67,shake:.86,density:.54,volume:.55,hud:true,stats:true,record:0,muted:false,rays:true}
export const views=['Close','Chase','Bonnet','Far']
const quality=['Eco','Auto','High','Ultra']
const controls=[
  ['density','Traffic density',0,100,1],['shake','Camera shake',0,130,1],['blur','Motion blur',0,100,1],['exposure','Brightness',70,135,1],['volume','Master volume',0,100,1]
]
const glyphs={
  settings:'<path d="M3 6h6m4 0h8M3 12h11m4 0h3M3 18h3m4 0h11"/><circle cx="11" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
  audio:'<path d="M3 9v6h4l5 4V5L7 9zM15 9q3 3 0 6m3-9q6 6 0 12"/>',
  muted:'<path d="M3 9v6h4l5 4V5L7 9zM16 10l5 5m0-5-5 5"/>',
  fullscreen:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  arrow:'<path d="M3 12h17m-7-7 7 7-7 7"/>',
  close:'<path d="m5 5 14 14M5 19 19 5"/>',
  camera:'<path d="m3 7 5 0 2-3h4l2 3h5v12H3z"/><circle cx="12" cy="13" r="3"/>',
  route:'<path d="m3 21 5-18m13 18L16 3m-4 18v-5m0-4V9m0-3V4"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>'
}
const svg=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+glyphs[k]+'</svg>'
const get=id=>document.getElementById(id)
const number=n=>String(n).padStart(2,'0')
const memory='slipstream-1.0'
export function readSettings(test){
  const settings={...defaults}
  if(test)return settings
  let saved
  try{
    saved=JSON.parse(localStorage.getItem(memory))
  }catch{return settings}
  if(!saved||typeof saved!=='object'||Array.isArray(saved))return settings
  if(Number.isInteger(saved.cam)&&saved.cam>=0&&saved.cam<views.length)settings.cam=saved.cam
  if(quality.includes(saved.quality))settings.quality=saved.quality
  if(weatherTypes.includes(saved.weather))settings.weather=saved.weather
  for(const k of ['hud','stats','muted','rays'])if(typeof saved[k]==='boolean')settings[k]=saved[k]
  for(const [k,,min,max] of controls){
    if(Number.isFinite(saved[k]))settings[k]=clamp(Math.round(saved[k]*100),min,max)/100
  }
  if(Number.isFinite(saved.record)&&saved.record>=0&&saved.record<=Number.MAX_SAFE_INTEGER)settings.record=saved.record
  return settings
}
const brand=`<div id="brand"><svg viewBox="0 0 63 28" fill="currentColor"><path d="M0 25 15 3h12L12 25zm18 0L33 3h12L30 25zm18 0L51 3h12L48 25z"/></svg>MORAX <b>HUB</b></div>`
function button(id,icon,title){return `<button id="${id}" class="square" title="${title}" aria-label="${title}">${svg(icon)}</button>`}
export function ui(app,settings,actions,test){
  app.innerHTML=`
  <section id="landing">
    <div id="brandbox">${brand}</div>
    <div class="tools">${button('speaker','audio','Sound · M')}${button('screen','fullscreen','Fullscreen · F11 / F')}</div>
    <div id="intro">
      <div class="overline"><i></i> ENDLESS DRIVE</div>
      <h1>SLIPSTREAM</h1>
      <div class="edition">LaFerrari <span>/</span> 6.3 L V12 <span>/</span> 7 SPEED</div>
      <div id="launch">
        <button class="primary" id="drive" disabled><span>LOADING</span>${svg('arrow')}</button>
        ${button('options','settings','Settings')}
      </div>
    </div>
    <div class="heroFoot"><div>${svg('route')} MIDTOWN <span>/</span> EASTBOUND</div><div id="best">PERSONAL BEST <b>0.00 KM</b></div></div>
  </section>
  <section id="hud" hidden>
    <div class="location"><i></i><span id="district"></span><b id="distance"></b></div>
    <div id="meters"><div id="rev"><div></div></div><div class="speedline"><div id="gear">1</div><b id="speed">0</b><span>KM/H</span></div>
      <div id="driveData"><span id="lamps">◀≡</span><span id="revN">950 RPM</span><span id="disc">BRAKE</span></div>
    </div>
    <div class="clean"><div>CLEAN RUN <strong id="km">0.00 KM</strong></div><div>PASSES <strong id="overtakes">0</strong></div></div>
    <div id="help"><kbd>W A S D</kbd> Drive <kbd>C</kbd> Camera <kbd>H</kbd> HUD <kbd>Esc</kbd> Pause</div>
  </section>
  <section id="actions" hidden>${button('camera','camera','Camera · C')}${button('pause','pause','Pause · Esc')}</section>
  <section id="touch" hidden>
    <div>${button('left','left','Left')}${button('right','right','Right')}</div>
    <div><button id="brake">BRAKE</button><button id="gas">GO</button></div>
  </section>
  <div id="stats" hidden></div><div id="toast" hidden></div>
  <section id="panel" hidden>
    <article>
      <header><h2>SETTINGS</h2>${button('close','close','Close')}</header>
      <div id="settings">
        <label>Camera<div class="select" id="cameras"></div></label>
        <label>Graphics<div class="select" id="quality"></div></label>
        <label>Weather<div class="select" id="weather"></div></label>
        ${controls.map(([k,label,min,max,step])=>`<label for="${k}">${label}<input type="range" id="${k}" min="${min}" max="${max}" step="${step}"><output></output></label>`).join('')}
        <label>Ray-traced reflections <input type="checkbox" id="rays"></label>
        <label>Driving HUD<input type="checkbox" id="showHud"></label>
        <label>FPS counter<input type="checkbox" id="showStats"></label>
      </div>
      <details><summary>Controls</summary>
        <p><kbd>W S</kbd> Accelerate / brake · <kbd>A D</kbd> Steer · Arrow keys also work</p>
        <p><kbd>Space</kbd> Handbrake · <kbd>R</kbd> Reset · <kbd>L</kbd> Lights</p>
        <p><kbd>C</kbd> Camera · <kbd>V</kbd> / <kbd>B</kbd> Look back · Drag or right stick to orbit</p>
        <p><kbd>H</kbd> HUD · <kbd>M</kbd> Sound · <kbd>F11</kbd> / <kbd>F</kbd> Fullscreen</p>
        <p><kbd>Esc</kbd> Pause / resume · <kbd>P</kbd> FPS · <kbd>T</kbd> Weather</p>
        <p>Gamepad · Left stick, RT / LT, A for handbrake, Y for camera, Start for pause</p>
      </details>
      <details><summary>Credits</summary><p>Slipstream by Morax Hub. LaFerrari by Ddiaz Design (CC BY-NC-SA 4.0). Toyota by takeover and Zhiguli by spacelynxcanfly (CC BY 4.0). Environment maps by Poly Haven. Full credits included with the game.</p></details>
      <div class="panelFoot"><button class="primary" id="resume">DONE</button><button id="restart">RESTART</button><button id="menu">MAIN MENU</button></div>
    </article>
  </section>`
  const found={}
  for(const e of app.querySelectorAll('[id]'))found[e.id]=e
  const D=found
  let mode='loading',timer=0,shown=false
  function save(){
    if(!test)try{localStorage.setItem(memory,JSON.stringify(settings))}catch{}
  }
  function notify(str){
    D.toast.textContent=str;D.toast.hidden=false;clearTimeout(timer)
    timer=setTimeout(()=>D.toast.hidden=true,1550)
  }
  const select=(e,options,k)=>{
    e.innerHTML=options.map((v,i)=>'<button>'+v+'</button>').join('')
    Array.from(e.children).forEach((button,i)=>button.onclick=()=>{
      settings[k]=k==='cam'?i:options[i]
      actions.settings(k);sync()
    })
  }
  select(D.cameras,views,'cam');select(D.quality,quality,'quality');select(D.weather,weatherTypes,'weather')
  for(const [k] of controls){
    D[k].oninput=()=>{
      settings[k]=Number(D[k].value)/100
      if(k==='volume')settings.muted=false
      actions.settings(k);sync()
    }
  }
  D.showHud.onchange=()=>{settings.hud=D.showHud.checked;sync()}
  D.rays.onchange=()=>{settings.rays=D.rays.checked;actions.settings('rays');sync()}
  D.showStats.onchange=()=>{settings.stats=D.showStats.checked;sync()}
  function sync(){
    D.speaker.innerHTML=svg(settings.muted||!settings.volume?'muted':'audio')
    D.best.querySelector('b').textContent=(settings.record/1000).toFixed(2)+' KM'
    D.showHud.checked=settings.hud;D.showStats.checked=settings.stats
    D.rays.checked=settings.rays
    D.rays.disabled=settings.quality==='Eco'
    for(const [k] of controls){
      const value=Math.round(settings[k]*100)
      D[k].value=value;D[k].nextElementSibling.value=value+'%'
    }
    Array.from(D.quality.children).forEach(e=>e.classList.toggle('active',settings.quality===e.textContent))
    Array.from(D.weather.children).forEach(e=>e.classList.toggle('active',settings.weather===e.textContent))
    Array.from(D.cameras.children).forEach((e,i)=>e.classList.toggle('active',settings.cam===i))
    D.stats.hidden=!settings.stats||mode!=='run'
    D.hud.hidden=mode!=='run'||!settings.hud
    D.actions.hidden=mode!=='run'
    D.actions.classList.toggle('pause-only',!settings.hud)
    D.camera.hidden=!settings.hud
    D.touch.hidden=mode!=='run'
    D.landing.hidden=!(mode==='menu'||mode==='loading')
    D.panel.hidden=mode!=='settings'&&mode!=='pause'
    D.menu.hidden=D.restart.hidden=mode!=='pause'
    D.resume.textContent=mode==='pause'?'RESUME':'DONE'
    D.panel.querySelector('h2').textContent=mode==='pause'?'PAUSED':'SETTINGS'
    D.options.disabled=D.drive.disabled=mode==='loading'
    D.drive.firstElementChild.textContent=mode==='loading'?'LOADING':'DRIVE'
    save()
  }
  function set(next){
    mode=next;D.toast.hidden=true;sync()
    if(mode==='run'&&!shown){
      D.help.classList.add('show');shown=true
      setTimeout(()=>D.help.classList.remove('show'),5200)
    }
  }
  for(const name of ['options','pause','resume','close'])D[name].onclick=()=>actions.pause()
  D.drive.onclick=()=>actions.run()
  D.restart.onclick=()=>actions.run()
  D.menu.onclick=()=>actions.menu()
  D.screen.onclick=actions.fullscreen
  D.speaker.onclick=actions.mute
  D.camera.onclick=actions.cam
  for(const name of ['left','right','gas','brake']){
    const e=D[name]
    e.onpointerdown=ev=>{ev.preventDefault();e.setPointerCapture(ev.pointerId);actions.touch(name,true)}
    e.onpointercancel=e.onlostpointercapture=e.onpointerup=()=>actions.touch(name,false)
  }
  D.panel.onclick=ev=>{if(ev.target===D.panel)actions.pause()}
  function show(p,fps){
    if(!D.stats.hidden)D.stats.textContent=fps
    if(D.hud.hidden)return
    D.speed.textContent=Math.round(p.speed*3.6)
    D.gear.textContent=p.gear
    D.rev.firstElementChild.style.transform='scaleX('+clamp(p.rpm/9250)+')'
    D.revN.textContent=(Math.round(p.rpm/50)*50)+' RPM'
    D.lamps.style.opacity=p.lights?'1':'.25'
    D.disc.style.color=p.heat>.7?'#ffbd45':p.brake>.1?'#ff5946':'#aaa'
    D.disc.textContent=p.heat>.7?'HOT':'BRAKE'
    D.km.textContent=(p.clean/1000).toFixed(2)+' KM'
    D.district.textContent=districts[p.district][1].toUpperCase()
    D.distance.textContent=(p.s/1000).toFixed(2)+' KM'
    D.overtakes.textContent=p.passes
  }
  sync()
  return {set,show,sync,save,notify,mode:()=>mode}
}
