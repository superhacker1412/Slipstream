import {roadFinish} from './roadFinish.js'
import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'

export function random(seed){
  let x=seed|0
  return ()=>{ x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296 }
}
function distantCity(){
  const c=document.createElement('canvas');c.width=4096;c.height=256
  const ctx=c.getContext('2d'),r=random(1954)
  for(const layer of [0,1])for(let j=0;j<214;j++){
    const x=j*19+4,w=9+Math.floor(r()*19)
    const cluster=.6+.4*Math.cos(.024*x+1.6)
    const h=(layer?5:9)+Math.floor((layer?25:57)*r()**2*cluster)
    const tone=Math.round((layer?80:117)+28*r())
    ctx.fillStyle='rgb('+tone+','+(tone+7)+','+(tone+15)+')'
    ctx.fillRect(x,256-h,w,h)
    if(r()>.35)ctx.fillRect(x+3,256-h-3,w-6,3)
    if(h>37){
      ctx.fillRect(x+.5*w,256-h-9,1,9)
      ctx.fillRect(x+.18*w,256-h-5,.64*w,3)
    }
    ctx.fillStyle='#1b283944';ctx.fillRect(x,256-h,.3*w,h)
    ctx.fillStyle='#ddd4be3b'
    for(let u=1;u<h-2;u+=2.7)ctx.fillRect(x+.34*w,256-u,.63*w,.47)
  }
  const t=new T.CanvasTexture(c);t.wrapS=T.RepeatWrapping;return t
}
function boards(){
  const canvas=document.createElement('canvas')
  canvas.width=2048;canvas.height=1024
  const c=canvas.getContext('2d')
  const panels=['MIDTOWN','BAY CROSSING','TERMINAL','CEDAR HILLS','SUMMIT','CENTRAL','BOTANIC RD','VIADUCT','WEST END','EAST DOCK','HARBOUR','LAKE AVE']
  for(let i=0;i<12;i++){
    c.save();c.translate(i%3*680+3,Math.floor(i/3)*256+4)
    c.fillStyle=i%3===1?'#215975':'#145449'
    c.beginPath();c.roundRect(0,0,674,248,9);c.fill()
    c.strokeStyle='#dde3d8';c.lineWidth=5
    c.beginPath();c.roundRect(6,6,662,236,7);c.stroke()
    c.fillStyle='#f5f6e9';c.font='bold 59px Arial';c.textAlign='center'
    c.fillText(panels[i],337,138,617)
    c.font='bold 30px Arial'
    c.fillText('EXPRESSWAY     /     E 0'+(i%6+1),337,59)
    for(const x of [155,519]){
      c.lineWidth=10;c.beginPath();c.moveTo(x,165);c.lineTo(x,216);c.moveTo(x-22,193);c.lineTo(x,216);c.lineTo(x+22,193);c.stroke()
    }
    c.restore()
  }
  const map=new T.CanvasTexture(canvas);map.anisotropy=4;return map
}
// Bake the recessed glazing, floor bands, mullions, interior blinds and window lighting
// into one facade sheet. The shader adds elevation- and angle-dependent reflections.
function facades(){
  const a=document.createElement('canvas');a.width=2048;a.height=2048
  const c=a.getContext('2d'),r=random(41477)
  for(let i=0;i<4;i++){
    const colors=['#ccc9c2','#59616a','#a7978c','#dfddd7']
    const rows=[8,8,8,8][i],cols=[13,16,10,12][i]
    c.save();c.translate(i%2*1024,Math.floor(i/2)*1024)
    for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
      const w=1024/cols,h=1024/rows
      c.save();c.translate(k*w,j*h)
      c.fillStyle=colors[i];c.fillRect(0,0,w+1,h+1)
      const m=[.4,2,11,6][i],t=[21,3,16,16][i],b=[46,5,20,30][i]
      c.fillStyle='#272b2d';c.fillRect(m-1,t-2,w-2*m+2,h-b-t+5)
      let v=20*r()|0
      c.fillStyle=r()>.984?'#ac9877':'rgb('+(v+41)+','+(v+49)+','+(v+58)+')'
      c.fillRect(m+2,t,w-m*2-4,h-b-t)
      if(r()<.44){
        c.fillStyle='rgba(212,210,198,.33)';c.fillRect(m+2,t,w-m*2-4,(h-t-b)*r())
      }
      c.fillStyle='rgba(15,25,29,.59)'
      if(r()<.42)for(let off=11;off<h-t-b;off+=4)c.fillRect(m+3,t+off,w-2*m-5,.65)
      c.fillRect(m+2,t,w-2*m-5,6);c.fillRect(m+2,t,3,h-b-t)
      c.fillRect(w/2,t,2,h-b-t)
      if(i===1||i===2)c.fillRect(m+1,t+21,w-2*m-2,2)
      c.fillStyle='#ffffff66';c.fillRect(m-1,h-b+3,w-2*m+2,2)
      c.fillStyle='#15171b99';c.fillRect(0,0,w+1,2)
      const g=c.createLinearGradient(0,0,0,30)
      g.addColorStop(0,'#14131670');g.addColorStop(1,'#14131600')
      c.fillStyle=g;c.fillRect(0,0,w+1,30)
      c.fillStyle='rgba(0,0,0,'+(.11*r())+')';c.fillRect(0,0,w,h)
      c.restore()
    }
    c.restore()
  }
  const map=new T.CanvasTexture(a);map.anisotropy=4;return map
}
// High-frequency aggregate, tar and branching repairs. Two independent lengths
// of this sheet are layered over the photographic asphalt with anisotropic mips.
function pavement(){
  const r=random(462622),sheet=document.createElement('canvas'),n=1536
  sheet.width=sheet.height=n
  const ctx=sheet.getContext('2d'),im=ctx.createImageData(n,n)
  for(let i=0;i<im.data.length;i+=4){
    const value=130+(r()+r()-1)*117
    im.data[i]=im.data[i+1]=im.data[i+2]=value;im.data[i+3]=255
  }
  ctx.putImageData(im,0,0)
  function fracture(x,y,a,steps,w){
    ctx.beginPath()
    ctx.moveTo(x,y)
    for(let j=0;j<steps;j++){
      a+=(r()-.5)*.52
      x+=Math.cos(a)*9+(r()-.5)*7;y+=Math.sin(a)*9+(r()-.5)*7
      ctx.lineTo(x,y)
      if(r()<.18)ctx.lineTo(x+r()*12-6,y+r()*12-6)
    }
    ctx.lineWidth=w*3;ctx.strokeStyle='#25221f33';ctx.stroke()
    ctx.lineWidth=w;ctx.strokeStyle='#201f1acc';ctx.stroke()
    if(steps>10)fracture(x,y,a+.84,9,w*.63)
  }
  for(let j=0;j<29;j++)fracture(100+r()*1310,r()*n,r()*.86+1.1,5+Math.floor(r()*28),.7+r()*1.2)
  const t=new T.CanvasTexture(sheet)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
  return t
}
const vert=`
attribute vec3 tint;
attribute float kind;
varying vec3 col;
varying vec3 pos;
varying vec2 st;
flat varying float tag;
void main(){
  col=tint;st=uv;tag=kind;
  vec4 v=modelMatrix*vec4(position,1.);
  pos=v.xyz;
  gl_Position=projectionMatrix*viewMatrix*v;
}`
const opaque=`
varying vec3 col;
varying vec3 pos;
varying vec2 st;
flat varying float tag;
uniform sampler2D tarmac,signs,walls,windows,ground,aggregate,skyline;
uniform float tunnel;
uniform float playerX;
uniform float advance;
uniform float brake;
uniform float jetGlow;
uniform float lamps;
uniform float mist;
uniform float shade;
uniform float beam;
uniform float rain,mirroring,clock,capture;
uniform sampler2D reflectionMap;
uniform vec2 frameSize;
// Pixel/stripe overlap. Preserve the integrated energy even when both
// edges of a line fall inside the same pixel at grazing incidence.
float stripe(float offset,float radius,float pixel){
  return clamp((radius-abs(offset)+.5*pixel)/pixel,0.,min(1.,2.*radius/pixel));
}
// Integrate a periodic lane dash over the pixel, including both adjacent
// dashes at the horizon. Local coordinates keep precision on long drives.
float dashCoverage(float s,float radius,float pixel){
  vec2 ends=mod(s+6.,12.)-6.+radius+vec2(-.5,.5)*pixel;
  vec2 cycles=floor(ends/12.);
  vec2 area=cycles*(2.*radius)+min(ends-cycles*12.,vec2(2.*radius));
  return clamp((area.y-area.x)/pixel,0.,1.);
}
void main(){
  if(mirroring>.5&&pos.y<.025)discard;
  float dist=length(cameraPosition-pos);
  float storm=smoothstep(.22,1.,rain);
  vec3 rgb=col;
  if(tag==1.||tag==2.||tag==3.){
  ${roadFinish}
  } else if(tag==4.){
    vec3 concrete=texture2D(walls,st/4.).rgb;
    float fw=max(.003,fwidth(st.x));
    float seam=stripe(mod(st.x,4.)-2.,.016,max(.016,fw*1.12));
    // Water dragged down the formwork. Use the poured panel's coordinates
    // rather than camera space so the thin streaks stay attached at speed.
    vec2 run=st*vec2(1.,.36);
    float stain=textureLod(aggregate,run*vec2(.73,.57)/1536.,0.).r-.51;
    float drip=texture2D(aggregate,run*vec2(10.2,.62)/1536.).r-.51;
    float rivulet=texture2D(aggregate,run*vec2(51.7,1.83)/1536.).r-.51;
    float wet=smoothstep(-.038,.29,stain+drip*.63+.23*rivulet);
    float fine=1.-smoothstep(.012,.09,fw);
    float scale=1.-smoothstep(60.,200.,dist);
    float pore=texture2D(aggregate,st*.23).r-.51;
    float soot=(.11*wet-.13*stain-.19*drip*scale-.25*fine*rivulet);
    rgb*=.61+.84*concrete-.17*seam-soot*(1.+.6*rain)+.37*pore;
    rgb*=mix(vec3(1.),vec3(.978,.94,.891),wet*scale);
    if(pos.y<1.15){
      float runoff=texture2D(walls,vec2(st.x*1.45,st.y*.14)).g;
      float damp=texture2D(tarmac,vec2(st.x*.12,st.y*.05)).g;
      rgb*=.17+.68*runoff+.56*damp;
      rgb*=.72+.28*smoothstep(.04,.85,pos.y+.47*stain);
      rgb*=1.-.34*seam;
      rgb*=1.-.11*smoothstep(.85,1.02,pos.y);
      float tie=length(vec2(mod(st.x+.5,2.)-1.,pos.y-.68));
      rgb*=1.-.45*(1.-smoothstep(.012,.023+fw*.53,tie))*min(1.,.031/fw);
    }
  } else if(tag==5.){
    rgb=texture2D(signs,st).rgb*col;
  } else if(tag>=6.&&tag<=9.){
    vec2 index=vec2(mod(tag,2.),1.-floor((tag-6.)*.5));
    vec2 uv=.5*(fract(st)*.996+.002+index);
    vec3 frame=textureGrad(windows,uv,dFdx(st)*.5,dFdy(st)*.5).rgb;
    float glass=smoothstep(.018,.052,frame.b-frame.r);
    vec3 ray=normalize(pos-cameraPosition);
    vec3 wall=normalize(cross(dFdx(pos),dFdy(pos)));
    vec3 r=reflect(ray,wall);
    vec2 storey=floor(st*vec2(13.,8.));
    vec2 bow=textureLod(aggregate,(storey+vec2(.5,7.5))/1536.,0.).rg-.5;
    vec2 sight=vec2(atan(r.z,r.x)*.159154943+.5,r.y*2.55+.006)+bow*vec2(.002,.03);
    vec4 block=textureLod(skyline,sight,clamp(log2(1.+dist*.006),0.,2.));
    float skyLight=smoothstep(-.14,.32,r.y);
    vec3 opposite=mix(vec3(.23,.235,.25),vec3(.77,.80,.85),skyLight);
    opposite=mix(opposite,block.rgb,block.a*.74);
    float fres=pow(1.-abs(dot(wall,ray)),3.);
    frame=mix(frame,opposite,glass*(.24+.45*fres));
    frame*=.84+.23*texture2D(walls,st*vec2(1.2,.64)).r;
    frame*=1.-.095*(1.-glass)*smoothstep(.42,.74,texture2D(aggregate,st*vec2(.23,.006)).r);
    float floorV=st.y*8.;
    float shadow=1.-smoothstep(.0,.23,fract(floorV));
    frame*=1.-.12*mix(shadow,.115,smoothstep(.035,.29,fwidth(floorV)));
    rgb=col*frame*(.8+.2*smoothstep(.0,14.,pos.y));
  } else if(tag==10.){
    rgb*=.26+1.43*texture2D(ground,st*.295).rgb+.49*texture2D(ground,st.yx*.081).g;
    rgb*=.43+.43*smoothstep(.1,.56,texture2D(ground,st*.18).r);
  } else if(tag==11.){
    vec3 r=normalize(pos-cameraPosition);
    float ripple=texture2D(walls,st*vec2(.14,1.37)+vec2(.0,.05*clock)).r-.5;
    ripple+=.55*(texture2D(aggregate,st*vec2(.001,.005)-clock*.0008).r-.51);
    vec4 block=texture2D(skyline,vec2(atan(r.z,r.x)*.159154943+.5+.012*ripple,-r.y*2.8+.006+ripple*.47));
    vec3 reflected=mix(vec3(.708,.725,.76),block.rgb,block.a);
    rgb=mix(rgb,reflected,.29+.33*pow(1.-abs(r.y),5.))+ripple*.20;
  } else if(tag==12.){
    float edge=sin(st.x*23.)*(1.-smoothstep(1.1,3.13,fwidth(st.x)*23.));
    rgb*=.80+.11*edge+.14*texture2D(walls,st*.41).r;
    rgb*=.76+.24*smoothstep(0.,.26,st.y);
  }
  float haze=1.-exp(-dist*dist*mist*mist);
  vec3 air=mix(mix(vec3(.805,.796,.785),vec3(.53,.582,.647),rain),vec3(.45,.455,.46),tunnel);
  // The far edge of the streamed city must dissolve into the same skyline
  // as the sky dome. A flat haze colour can cut off the lower half of a tower.
  if(haze>.34){
    vec3 ray=normalize(pos-cameraPosition);
    vec4 blocks=textureLod(skyline,vec2(atan(ray.z,ray.x)*.159154943+.5,ray.y*2.8+.006),0.);
    float layer=smoothstep(.34,.89,haze)*blocks.a*(.38-.27*rain)*smoothstep(-.035,-.01,ray.y);
    air=sqrt(mix(air*air,blocks.rgb*blocks.rgb,layer));
  }
  if(tag<.5||tag>3.5){
    float lamp=smoothstep(1.15,1.4,rgb.r);
    rgb*=mix(vec3(1.),vec3(.63,.694,.78),rain*(1.-lamp)*(1.-tunnel*.84));
  }
  rgb=mix(rgb,air,haze);
  gl_FragColor=vec4(pow(max(rgb,vec3(.0)),vec3(2.2)),capture>.5?dist/(dist+15.):1.);
}`
const plant=`
varying vec3 col;
varying vec3 pos;
varying vec2 st;
flat varying float tag;
uniform sampler2D crowns,grass,canopy;
uniform float rain,mirroring,capture,multisample;
uniform float clock;
uniform float mist;
void main(){
  if(mirroring>.5&&pos.y<.02)discard;
  float dist=length(cameraPosition-pos);
  vec2 uv=st;
  if(dist<78.){
    float flex=tag==1.?uv.y:(tag==2.?fract(uv.y*2.):fract(uv.y*3.));
    uv.x+=smoothstep(.26,1.,flex)*sin(st.y*98.+clock*3.)*(tag==1.?.018:.00093);
  }
  vec4 leaf=tag==2.?texture2D(canopy,uv):(tag<.5?texture2D(crowns,uv):texture2D(grass,uv));
  // Only the multisampled beauty pass can use fractional sample coverage.
  // Alpha in the street probe stores distance for reflection parallax.
  float cutoff=max(.22,.48-dist*.0025);
  float coverage=1.;
  if(multisample>.5&&capture<.5&&mirroring<.5){
    float band=clamp(.52*fwidth(leaf.a),.08,.9*cutoff);
    coverage=smoothstep(cutoff-band,cutoff+band,leaf.a);
    if(coverage<=0.)discard;
  }else if(leaf.a<cutoff)discard;
  leaf.rgb/=max(.01,leaf.a);
  vec3 rgb=leaf.rgb*col;
  float haze=1.-exp(-dist*dist*mist*mist);
  rgb*=mix(vec3(.87,.90,.94),vec3(.58,.655,.735),rain);
  rgb=mix(rgb,mix(vec3(.805,.796,.785),vec3(.53,.582,.647),rain),haze);
  gl_FragColor=vec4(pow(rgb,vec3(2.2)),capture>.5?dist/(dist+15.):coverage);
}`
export async function materials(scene){
  const loader=new T.TextureLoader(),hdr=new HDRLoader()
  const dir='assets/world/'
  const [tarmac,walls,crowns,grass,city,sky,ground,canopy]=await Promise.all(['asphalt.jpg','concrete.jpg','tree-impostors.webp','grass.webp','city.hdr','sky.hdr','ground.jpg','canopy.png'].map(f=>(f.endsWith('.hdr')?hdr:loader).loadAsync(dir+f)))
  for(const t of [canopy,crowns,grass])t.premultiplyAlpha=true
  for(const t of [walls,tarmac,ground]){
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.anisotropy=t===tarmac?8:4
  }
  city.mapping=T.EquirectangularReflectionMapping
  scene.environment=city
  scene.environmentIntensity=.75
  const sun=new T.DirectionalLight(0xfff2dc,1.76)
  sun.position.set(-19,31,12)
  const fill=new T.HemisphereLight(0xeaefff,0xa7927d,.81)
  scene.add(sun,fill)
  const rain={value:0},clock={value:0},flash={value:0}
  const skyline={value:distantCity()},aggregate={value:pavement()}
  const skyShell=new T.Mesh(new T.SphereGeometry(850,40,22),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{sky:{value:sky},noiseMap:aggregate,skyline,rain,clock,flash},
    vertexShader:`varying vec3 dir;
    void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;uniform sampler2D sky,noiseMap,skyline;uniform float rain,clock,flash;
    float stratus(vec2 p){
      vec2 f=fract(p);
      return textureLod(noiseMap,(floor(p)+f*f*(3.-2.*f)+.5)/1536.,0.).r-.51;
    }
    void main(){
      vec3 d=normalize(dir);vec2 uv=vec2(atan(d.z,d.x)*.159154943+.5,asin(max(.01,d.y))*.318309886+.5);
      vec3 c=texture2D(sky,uv).rgb;
      c=c/(.7+c);
      vec2 uvCloud=d.xz/(max(.0,d.y)+.184)*1.67+vec2(.019,.006)*clock;
      mat2 turn=mat2(1.74,1.17,-1.17,1.74);
      float cloud=stratus(uvCloud);
      for(int i=0;i<4;i++){
        uvCloud=turn*uvCloud;
        cloud+=stratus(uvCloud)*(.52*exp2(-float(i)));
      }
      float up=smoothstep(.0,.49,d.y);
      c=mix(vec3(.615,.612,.627),mix(vec3(.461,.463,.515),c,.28),up);
      c+=.32*cloud*smoothstep(.006,.18,d.y);
      vec3 dark=mix(vec3(.245,.29,.368),vec3(.058,.073,.11),up);
      dark*=clamp(1.+1.0*cloud*smoothstep(.006,.19,d.y),.43,1.46);
      c=mix(c,dark,rain)+flash*vec3(.79,.89,1.);
      vec4 blocks=texture2D(skyline,vec2(uv.x,d.y*2.8+.006));
      c=mix(c,blocks.rgb*blocks.rgb,blocks.a*(.38-.27*rain)*smoothstep(-.035,-.01,d.y));
      gl_FragColor=vec4(c,1.);
    }`}))
  skyShell.renderOrder=5
  skyShell.layers.enable(2)
  scene.add(skyShell)
  const uniforms={skyline,jetGlow:{value:0},multisample:{value:0}}
  const values={tarmac,walls,crowns,grass,ground,canopy,clock:0,windows:facades(),signs:boards(),mist:.00315,tunnel:0,playerX:0,advance:0,shade:0,brake:0,lamps:1,beam:0}
  for(const [key,value] of Object.entries(values))uniforms[key]={value}
  Object.assign(uniforms,{rain,clock,flash,aggregate,capture:{value:0},mirroring:{value:0},reflectionMap:{value:null},frameSize:{value:new T.Vector2(1,1)}})
  return {main:new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:vert,fragmentShader:opaque}),
    foliage:new T.ShaderMaterial({uniforms,alphaToCoverage:true,side:T.DoubleSide,vertexShader:'uniform float clock, advance, rain;\n'+vert.replace('pos=v.xyz;',`
      float h=kind==1.?uv.y:(kind==2.?fract(uv.y*2.):fract(uv.y*3.));
      float anchor=smoothstep(.06,1.,h);
      float offset=(advance-v.z)*.39+position.x*.33;
      float force=.62+.38*sin(offset*.34-clock*1.57);
      float sway=sin(offset-clock*1.94)+.32*sin(position.z*1.25+clock*3.8);
      float bend=anchor*force*(kind==1.?.152:.29)*(1.+1.05*rain);
      v.x+=bend*(sway+.48);
      v.z+=bend*(.51*sway+.23);
      v.y-=bend*abs(sway)*.17;
      pos=v.xyz;`),fragmentShader:plant}),uniforms,sun,fill}
}
