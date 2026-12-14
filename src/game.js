import {createGraphics} from './graphics.js'
import {createCar} from './car.js'
import {createWorld} from './world.js'
import {createTraffic} from './traffic.js'
import {DriveAudio} from './audio.js'
import {player,road,step,STEP,clamp,follow,rackAngle} from './drive.js'
import {readSettings,ui,weatherTypes,views} from './controls.js'
import {createRain} from './rain.js'
import {prepareReflections} from './reflections.js'
import {createSkids} from './skids.js'
import {createVapour} from './vapour.js'
import {createExhaust} from './exhaust.js'
import {createFrameBudget} from './frameBudget.js'

export async function start(qa){
  const app=document.getElementById('app'),canvas=document.getElementById('world')
  const settings=readSettings(qa)
  const p=player(),audio=new DriveAudio()
  const keys={throttle:0,brake:0,hand:0,steer:0,analog:false},down=new Set(),touch={}
  const previous={...p},pose={...p}
  const interpolate=['x','s','speed','yaw','yawV','steer','hand','time','vx','accel','lateralAcc']
  const budget=createFrameBudget()
  let last=0,accumulator=0,auto=1,frames=0,elapsed=0,fps='— FPS'
  let dragging=false,orbit=0,tilt=0,hold=0,dragX=0,dragY=0,rear=false,dirty=true,lastHud=0,padStart=false,padCam=false
  let lostGraphics=false,focused=true
  const vol=()=>audio.setVolume(settings.muted||qa?0:settings.volume)
  const actions={
    run(){
      reset()
      activate()
    },
    pause(){
      if(lostGraphics)return
      if(hud.mode()==='run'){clear();audio.pause(true);hud.set('pause')}
      else if(hud.mode()==='pause')activate()
      else if(hud.mode()==='settings')hud.set('menu')
      else if(hud.mode()==='menu')hud.set('settings')
    },
    menu(){clear();audio.pause(true);reset();hud.set('menu');dirty=true},
    mute(){settings.muted=!settings.muted;vol();hud.sync();if(hud.mode()==='run')hud.notify(settings.muted?'Muted':'Sound on')},
    cam(){settings.cam=(settings.cam+1)%views.length;actions.settings('cam');hud.sync();hud.notify(views[settings.cam])},
    settings(k){
      if(k==='quality'){budget.reset(true);auto=1;resize()}
      if(k==='volume')vol()
      if(k==='cam'||k==='weather')g.cut()
      dirty=true
    },
    fullscreen(){
      if(window.chrome?.webview&&!qa){window.chrome.webview.postMessage('fullscreen-toggle');return}
      if(document.fullscreenElement)document.exitFullscreen()
      else document.documentElement.requestFullscreen().catch(()=>hud.notify('Fullscreen unavailable'))
    },
    touch(k,on){touch[k]=on}
  }
  const hud=ui(app,settings,actions,qa)
  const g=createGraphics(canvas)
  const [car,traffic,world]=await Promise.all([createCar(),createTraffic(g.scene),createWorld(g.scene)])
  g.scene.add(car.root)
  car.reflection=await prepareReflections(car,g.scene,world)
  const skids=createSkids(g.scene)
  const exhaust=createExhaust(car.body),vapour=createVapour(car.body)
  const rain=createRain(g.scene)
  g.connectSurface(world.mat.uniforms)
  function resize(){
    const scale={Eco:.72,High:1,Ultra:1,Auto:auto}[settings.quality]||1
    g.resize(scale,settings.quality);dirty=true
  }
  function reset(){
    settings.record=Math.max(settings.record,p.record)
    Object.assign(p,player())
    Object.assign(previous,p)
    skids.reset()
    traffic.reset()
    traffic.step(STEP,p,settings.density)
    accumulator=0;last=0;orbit=0;dragging=false;rear=false;g.cut();world.resetLight(p)
    clear()
  }
  function activate(){
    hud.set('run');vol()
    audio.pause(false)
    audio.start().then(ok=>{if(!ok)hud.notify('Audio unavailable')}).catch(()=>hud.notify('Audio unavailable'))
    g.cut();last=0;frames=0;elapsed=0;budget.reset()
    document.activeElement?.blur()
  }
  function clear(){
    down.clear()
    for(const k of Object.keys(touch))touch[k]=false
    dragging=false;orbit=tilt=hold=0;rear=false
    keys.throttle=keys.brake=keys.hand=keys.steer=0
    keys.analog=false
  }
  function draw(dt,home=false,look=false,angle=0,alpha=1){
    Object.assign(pose,p)
    pose.orbitPitch=tilt
    if(alpha<1)for(const k of interpolate)pose[k]=previous[k]+(p[k]-previous[k])*alpha
    p.rain=pose.rain=settings.weather==='Storm'?.95:settings.weather==='Rain'?.41:0
    const lightning=(p.time+14.3)%21.4
    p.thunder=pose.thunder=p.rain>.8&&lightning>2.8&&lightning<3.05?.85:0
    pose.flash=p.rain>.8?.34*Math.exp(-lightning*4.8)+.12*Math.exp(-Math.abs(lightning-.28)*9):0
    const cover=world.update(dt,pose,settings.quality)
    pose.cover=cover
    skids.update(pose,settings.quality)
    rain(pose,traffic.cars,settings.quality,cover)
    pose.steer=rackAngle(pose)
    car.update(dt,pose)
    world.mat.uniforms.jetGlow.value=exhaust(pose,home)
    vapour(pose,home)
    traffic.render(pose,road,true,look||home||Math.abs(angle)>1.45,alpha)
    g.draw(pose,car,dt,settings,home,look,angle,traffic.cars,alpha)
    dirty=false
  }
  function press(e){
    if(e.ctrlKey||e.metaKey||e.altKey)return
    const code=e.code,mode=hud.mode()
    if(mode==='loading'||lostGraphics)return
    if(mode==='menu'&&code==='KeyM'){if(!e.repeat)actions.mute();return}
    if((code==='Enter'||code==='Space')&&e.target?.closest?.('button,input,summary'))return
    if(['Escape','KeyF'].includes(code)){
      e.preventDefault()
      if(!e.repeat)(code==='KeyF'?actions.fullscreen:actions.pause)()
      return
    }
    if(mode==='settings'||mode==='pause')return
    if(mode==='menu'&&['Enter','KeyW','ArrowUp','Space'].includes(code)&&!e.repeat){
      e.preventDefault();actions.run()
      if(code==='Space')return
    }
    if(hud.mode()!=='run')return
    if(code.startsWith('Arrow')||code==='Space')e.preventDefault()
    down.add(code)
    if(e.repeat)return
    if(code==='KeyR'){reset();hud.notify('New run')}
    if(code==='KeyH'){settings.hud=!settings.hud;hud.sync()}
    if(code==='KeyP'){settings.stats=!settings.stats;hud.sync()}
    if(code==='KeyL'){p.lights=!p.lights;hud.notify(p.lights?'Lights on':'Lights off')}
    if(code==='KeyM')actions.mute()
    if(code==='KeyT'){
      settings.weather=weatherTypes[(weatherTypes.indexOf(settings.weather)+1)%weatherTypes.length]
      actions.settings('weather');hud.sync();hud.notify(settings.weather)
    }
    if(code==='KeyC')actions.cam()
  }
  function lose(){
    if(qa)return
    clear()
    if(hud.mode()==='run')actions.pause()
  }
  addEventListener('keydown',press)
  addEventListener('keyup',e=>down.delete(e.code))
  addEventListener('blur',()=>{if(!qa)focused=false;lose()})
  addEventListener('focus',()=>{focused=true})
  addEventListener('visibilitychange',()=>{if(document.hidden)lose();else dirty=true})
  addEventListener('resize',resize)
  addEventListener('pagehide',hud.save)
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();lose();lostGraphics=true
    if(qa)throw Error('Lost WebGL context')
    hud.notify('Graphics paused · restoring')
  })
  canvas.addEventListener('webglcontextrestored',()=>location.reload())
  canvas.addEventListener('pointerdown',e=>{
    if(hud.mode()!=='run'||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    dragging=true;dragX=e.clientX;dragY=e.clientY
  })
  function lookAround(dx,dy){
    orbit=Math.atan2(Math.sin(orbit+dx),Math.cos(orbit+dx))
    tilt=clamp(tilt+dy,-.35,.9)
    hold=1.4
  }
  canvas.addEventListener('pointermove',e=>{
    if(!dragging||!canvas.hasPointerCapture(e.pointerId))return
    lookAround((e.clientX-dragX)*.006,(e.clientY-dragY)*.004)
    dragX=e.clientX;dragY=e.clientY
  })
  canvas.addEventListener('lostpointercapture',()=>dragging=false)
  function input(dt){
    if(!focused||(!qa&&document.hidden))return
    const pad=navigator.getGamepads?.()?.find(p=>p&&p.connected!==false)
    const btn=i=>pad?.buttons[i]?.value||0
    const select=btn(9)>.5,change=btn(3)>.5
    if(select&&!padStart)(hud.mode()==='menu'?actions.run:actions.pause)()
    if(change&&!padCam&&hud.mode()==='run')actions.cam()
    padStart=select;padCam=change
    if(hud.mode()!=='run')return
    const axis=pad?.axes[0]||0
    const digital=+(down.has('KeyD')||down.has('ArrowRight')||!!touch.right)
      -(down.has('KeyA')||down.has('ArrowLeft')||!!touch.left)
    keys.analog=!!pad&&!digital
    keys.steer=digital||Math.sign(axis)*clamp((Math.abs(axis)-.09)/.91)**1.6
    keys.throttle=down.has('KeyW')||down.has('ArrowUp')||touch.gas?1:btn(7)
    keys.brake=down.has('KeyS')||down.has('ArrowDown')||touch.brake?1:btn(6)
    keys.hand=down.has('Space')?1:btn(0)
    const nextRear=down.has('KeyV')||down.has('KeyB')||btn(2)>.6
    if(rear!==nextRear)g.cut()
    rear=nextRear
    const lookX=pad?.axes[2]||0,lookY=pad?.axes[3]||0
    if(Math.abs(lookX)>.15||Math.abs(lookY)>.15)
      lookAround(Math.abs(lookX)>.15?lookX*2.6*dt:0,Math.abs(lookY)>.15?lookY*1.6*dt:0)
    hold=Math.max(0,hold-dt)
    if(!dragging&&!hold){
      orbit=follow(orbit,0,3,dt)
      tilt=follow(tilt,0,3,dt)
      if(Math.abs(orbit)+Math.abs(tilt)<1e-6)orbit=tilt=0
    }
  }
  function tick(now){
    if(lostGraphics)return
    const raw=last?Math.max(0,(now-last)*.001):1/60
    last=now
    const dt=Math.min(raw,.15)
    input(dt)
    if(hud.mode()==='run'){
      accumulator+=dt
      while(accumulator+1e-9>=STEP){
        for(const k of interpolate)previous[k]=p[k]
        const shoulder=p.shoulder
        step(p,keys,traffic,settings.density)
        if(shoulder<.5&&p.shoulder>=.5)hud.notify('Shoulder · return to lane')
        accumulator-=STEP
      }
      draw(dt,false,rear,orbit,clamp(accumulator/STEP))
      audio.update(dt,p,traffic.cars)
      frames++;elapsed+=raw
      if(elapsed>=.5){
        fps=Math.round(frames/elapsed)+' FPS'
        frames=0;elapsed=0
        if(p.record>settings.record){
          settings.record=p.record
          hud.save()
        }
      }
      if(settings.quality==='Auto'){
        const next=budget.sample(raw)
        if(next!==undefined){auto=next;resize()}
      }
      if(now-lastHud>32){hud.show(p,fps);lastHud=now}
    }else if(dirty)draw(0,hud.mode()==='menu'||hud.mode()==='settings')
  }
  resize()
  reset()
  await document.fonts.ready
  draw(0,true)
  hud.set('menu')
  if(qa){
    const {inspect}=await import('../tools/qa.js')
    return inspect({qa,g,p,keys,settings,draw,traffic,world,car,hud,tick,audio,actions,resize})
  }
  function animate(t){tick(t);requestAnimationFrame(animate)}
  requestAnimationFrame(animate)
}
