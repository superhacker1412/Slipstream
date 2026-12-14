import * as T from 'three'
import {road,slope,zone,clamp,follow} from './drive.js'
import {materials,random} from './materials.js'
import {tunnel} from './tunnel.js'
import {bridge,barge} from './bridge.js'
import {probeFaces,probeHeight} from './probe.js'

const S=48, PI=Math.PI
const tone=(a,f)=>[a[0]*f,a[1]*f,a[2]*f]
const gray=v=>[v,v*.99,v*.97],white=[1,1,1],steel=[.33,.346,.35],rim=[.72,.73,.723],ink=[.115,.128,.131]
const plain=[0,0,1,1]
class Batch {
  constructor(center){
    this.org=road(center)
    this.s=center
    this.P=[];this.C=[];this.U=[];this.K=[];this.I=[]
  }
  point(x,y,l){return [x+road(l)-this.org,y,this.s-l]}
  q(a,b,c,d,color,mode=0,uv=plain,top=null){
    const i=this.K.length
    this.P.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2],d[0],d[1],d[2])
    this.I.push(i,i+1,i+2,i+2,i+3,i)
    this.K.push(mode,mode,mode,mode)
    this.U.push(uv[0],uv[1],uv[2],uv[1],uv[2],uv[3],uv[0],uv[3])
    const t=top||color
    this.C.push(color[0],color[1],color[2],color[0],color[1],color[2],t[0],t[1],t[2],t[0],t[1],t[2])
  }
  box(x,y,l,w,h,d,color,mode=0,sides=1,fade=1){
    const u=x-w*.5,v=x+w*.5,a=l-d*.5,b=l+d*.5,t=y+h
    const A=[u,y,a],B=[v,y,a],C=[v,y,b],D=[u,y,b],E=[u,t,a],F=[v,t,a],G=[v,t,b],H=[u,t,b]
    const atlas=mode>=6&&mode<=9
    const ww=atlas?w/26:w,hh=atlas?h/26:h,dd=atlas?d/26:d
    let shade=tone(color,.83)
    this.q(A,B,F,E,tone(shade,fade),mode,[0,0,ww,hh],shade)
    this.q(D,C,G,H,tone(color,fade),mode,[0,0,ww,hh],color)
    shade=tone(color,.93)
    this.q(A,D,H,E,tone(shade,fade),mode,[0,0,dd,hh],shade)
    this.q(B,C,G,F,tone(color,fade),mode,[0,0,dd,hh],color)
    if(sides)this.q(E,F,G,H,tone(color,1.12))
    if(sides>1)this.q(A,B,C,D,tone(color,.65))
  }
  beam(a,b,width,color,n=5,top=width){
    const A=new T.Vector3(...a),B=new T.Vector3(...b),dir=B.clone().sub(A).normalize()
    const axis=dir.clone().cross(Math.abs(dir.y)>.93?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize()
    const axis2=dir.clone().cross(axis)
    let lastA,lastB
    for(let k=0;k<=n;k++){
      const angle=k*2*PI/n,rad=axis.clone().multiplyScalar(Math.cos(angle)).addScaledVector(axis2,Math.sin(angle))
      const p=A.clone().addScaledVector(rad,width/2).toArray(),q=B.clone().addScaledVector(rad,top/2).toArray()
      if(k)this.q(lastA,p,q,lastB,tone(color,.88+rad.y*.26-rad.x*.16))
      lastA=p;lastB=q
    }
  }
  surface(target,mat){
    if(this.K.length===0)return
    const g=new T.BufferGeometry()
    for(const [n,k,size] of [['position','P',3],['tint','C',3],['uv','U',2],['kind','K',1]])g.setAttribute(n,new T.Float32BufferAttribute(this[k],size))
    g.setIndex(this.I);g.computeBoundingBox();g.computeBoundingSphere()
    target.add(new T.Mesh(g,mat))
  }
}
function lighting(l,x){
  let z=zone(Math.floor(l/S)),t=l-Math.floor(l/S)*S
  if(z.kind==='tunnel'){
    const inTunnel=Math.min(t+z.index*S,z.left*S-t)
    return [.55,.535,.52].map(c=>c+.19*Math.cos(l*PI/6)**4+.24*(1-clamp(inTunnel/15)))
  }
  if(z.kind==='bridge')return gray(.99-.045*Math.exp(-Math.pow((t-24)/3,2)))
  let sh=1-.025*Math.cos(l*.095)-.085*(.5+.5*Math.cos(l*.06+x*.08))
  if(z.kind==='park')sh-=.14*Math.pow(Math.abs(Math.sin(l*.192+x*.15)*Math.cos(l*.422-x*.242)),2)
  if(z.kind==='city'&&z.id!==0&&z.index%4===2)sh-=.29*Math.exp(-Math.pow((t-20-x*.08)/7.5,4))
  return [sh,sh,sh*1.018]
}
function lane(b,z,n){
  const s=n*S,mode=z.kind==='bridge'?2:z.kind==='tunnel'?3:1
  const uvS=(n%1024)*S
  for(let m=0;m<S;m+=2){
    const a=s+m,c=a+2
    const x=b.point(-9.23,0,a),y=b.point(9.23,0,a),u=b.point(9.23,0,c),v=b.point(-9.23,0,c)
    b.q(x,y,u,v,lighting(a,0),mode,[-9.23,uvS+m,9.23,uvS+m+2],lighting(c,0))
    for(const h of [-1,1]){
      const wall=(m,alt,off)=>b.point(h*(9.2+off),alt,m)
      const wallLight=z.kind==='tunnel'?.61:.92
      const height=z.kind==='park'?.57:z.kind==='bridge'?.62:1.05
      const u=(n%16)*S+m
      b.q(wall(a,0,0),wall(c,0,0),wall(c,.32,.10),wall(a,.32,.10),gray(.37*wallLight),4,[u,0,u+2,.32],gray(.76*wallLight))
      b.q(wall(a,.32,.1),wall(c,.32,.1),wall(c,height-.035,.21),wall(a,height-.035,.21),gray(.68*wallLight),4,[u,.32,u+2,height-.035],gray(.8*wallLight))
      b.q(wall(a,height-.035,.21),wall(c,height-.035,.21),wall(c,height,.246),wall(a,height,.246),gray(.77*wallLight),4,[u,height-.035,u+2,height],gray(.9*wallLight))
      b.q(wall(a,height,.246),wall(c,height,.246),wall(c,height,.63),wall(a,height,.63),gray(.93*wallLight),4,[u,height,u+2,height+.384])
      b.q(wall(a,height,.63),wall(c,height,.63),wall(c,-.04,.63),wall(a,-.04,.63),gray(.45),4,[u,height,u+2,-.04])
      if(z.kind==='park'||z.kind==='bridge'){
        for(const yy of [.8,1.015]){
          b.q(wall(a,yy,.32),wall(c,yy,.32),wall(c,yy+.072,.32),wall(a,yy+.072,.32),gray(.125),0,plain,gray(.26))
          b.q(wall(a,yy+.072,.32),wall(c,yy+.072,.32),wall(c,yy+.097,.365),wall(a,yy+.097,.365),gray(.31),0,plain,gray(.435))
          b.q(wall(a,yy+.097,.365),wall(c,yy+.097,.365),wall(c,yy+.074,.42),wall(a,yy+.074,.42),gray(.365),0,plain,gray(.21))
        }
        if(m%4===0)b.box(...b.point(h*9.56,height,a),.10,1.12-height,.10,gray(.21))
      }
      if(m%12===0){
        b.box(...b.point(h*9.305,.38,a),.066,.11,.166,gray(.29))
        b.box(...b.point(h*9.266,.405,a),.034,.06,.118,h===1?[.88,.784,.52]:[.72,.254,.12])
      }
    }
  }
}
function lamppost(b,s,h){
  const [x,y,l]=b.point(h*9.95,0,s)
  b.box(x,-.04,l,.38,.9,.38,gray(.53),4)
  b.box(x,.86,l,.31,.06,.31,ink)
  b.beam([x,.92,l],[x,10.59,l],.159,gray(.22),7,.088)
  b.beam([x,10.53,l],[x-h*.38,10.57,l],.084,gray(.22))
  b.box(x-h*.58,10.485,l,.68,.111,.324,gray(.205),0,2)
  b.box(x-h*.58,10.596,l,.59,.042,.256,steel)
  b.box(x-h*.639,10.469,l,.473,.018,.214,[.89,.866,.79],0,2)
}
function gantry(b,n,id){
  const s=n*S+25,[x,,d]=b.point(0,0,s)
  for(const h of [-1,1]){
    b.box(x+h*10,.1,d+.31,.46,6.72,.82,steel)
    b.box(x+h*10,-.04,d+.31,.74,1.9,1.02,gray(.56),4)
  }
  for(let k=0;k<2;k++){
    const l=d+k*.62
    for(const y of [5.78,6.66])b.box(x,y,l,20.4,.114,.13,steel,0,2)
    for(let j=-10;j<10;j++)b.beam([x+j,j%2?6.69:5.83,l],[x+j+1,j%2?5.83:6.69,l],.065,steel,4)
  }
  for(const side of [-1,1]){
    const nd=(id+(side>0?1:0))%12,u=nd%3*680/2048,v=1-Math.floor(nd/3)*.25
    const a=x+side*3.7,l=d+.82
    b.box(a,5.51,d+.725,6.14,2.27,.155,gray(.35),0,2)
    b.q([a-3,5.55,l],[a+3,5.55,l],[a+3,7.76,l],[a-3,7.76,l],white,5,[u,v-.246,u+.33,v])
    for(const h of [-2,2]){
      b.box(a+h,5.33,d+.6,.09,1.63,.13,steel)
      b.box(a+h,5.31,d+.92,.068,.105,.82,steel)
      b.box(a+h,5.23,d+1.36,.53,.19,.18,gray(.23),0,2)
    }
  }
}
// The architectural palette multiplies both the curtain wall and its frame.
// Keep the light precast offices neutral and separate the older masonry from
// the more recent green, blue and bronze glazed blocks.
const finishes=[
  [[1,.989,.963],[.692,.666,.626]],[[.89,.935,.96],[.515,.54,.56]],
  [[.72,.936,.944],[.35,.405,.43]],[[.78,.875,1.04],[.373,.405,.48]],
  [[1.07,.85,.714],[.595,.379,.271]],[[.972,.936,.873],[.673,.633,.56]],
  [[.996,.895,.78],[.541,.487,.433]],[[.814,.852,.892],[.469,.472,.477]]
]
function chamferedTower(b,x,y,d,w,h,depth,tint,mass,mode){
  const a=w/2,c=depth/2,e=Math.min(a,c)*.49
  const outline=[[-a,-c+e],[-a+e,-c],[a-e,-c],[a,-c+e],[a,c-e],[a-e,c],[-a+e,c],[-a,c-e]]
  let offset=0
  for(let j=0;j<8;j++){
    const [u,v]=outline[j],[U,V]=outline[(j+1)%8],length=Math.hypot(U-u,V-v)
    const point=(X,Z,Y)=>[x+X,Y,d+Z],shade=.854+.096*(u-U)/length+.042*(V-v)/length
    const shadeTint=tone(tint,shade)
    const A=point(u,v,y+h),B=point(U,V,y+h),C=point(u,v,y+h+.62),D=point(U,V,y+h+.62)
    b.q(point(u,v,y),point(U,V,y),B,A,tone(shadeTint,.63),mode,[offset/26,0,(offset+length)/26,h/26],shadeTint)
    b.q(A,B,D,C,tone(mass,shade),4,[0,0,length,.62])
    b.q(C,D,[x,y+h+.62,d],[x,y+h+.62,d],mass)
    offset+=length
  }
  b.box(x,y+h+.62,d,.61*w,3.25,.6*depth,tone(tint,.77),7)
  b.box(x,y+h+3.87,d,.62*w,.42,.61*depth,mass,4)
  b.box(x,y+h+4.29,d,.28*w,2.4,.26*depth,tone(mass,.87),4)
}
function building(b,x,y,d,w,h,depth,r,style,near=true){
  const id=2*style+(r()>.55?1:0),lum=.9+r()*.15
  const tint=tone(finishes[id][0],lum)
  const mass=tone(finishes[id][1],.87+.27*r())
  const form=Math.abs(Math.round(x*29+d*5+w))%9
  if(h>=26&&(style===1&&form<5||!near&&form===4)){
    chamferedTower(b,x,y,d,w,h,depth,tint,mass,6+style)
    return
  }
  if(!near && h>56 && form===2){
    // Tapered glass towers with a ring beam and mechanical crown.
    const slices=24,radius=Math.min(w,depth)/2,cap=y+h
    for(let i=0;i<slices;i++){
      let a=i*2*PI/slices,k=(i+1)*2*PI/slices
      const p=(theta,yy,R)=>[x+R*Math.sin(theta),yy,d+R*Math.cos(theta)]
      let sh=tone(tint,.82-.19*Math.sin(a)+.032*Math.cos(k*7))
      b.q(p(a,y,radius),p(k,y,radius),p(k,cap,.91*radius),p(a,cap,.91*radius),tone(sh,.52),7,[i/8,0,(i+1)/8,h/26],sh)
      b.q(p(a,cap,.93*radius),p(k,cap,.93*radius),p(k,cap+1.86,.93*radius),p(a,cap+1.86,.93*radius),tone(sh,.61))
    }
    b.box(x,cap,d,radius*.96,3.3,radius*.85,mass,4)
    b.box(x,cap,d,.5,14,.5,steel)
    b.box(x,cap+14,d,.53,.52,.53,[1,.05,.015])
    return
  }
  // Set-back slab with an inhabited podium and a narrower main tower.
  const setback=h>=26&&style!==0&&(form===1||form===6||style===3&&form===8)
  if(setback){
    const base=3.25*(form===1?3:5),side=Math.sign(x)
    b.box(x,y,d,w,base,depth,tone(tint,.87),6,0,.64)
    b.box(x,y+base-.24,d,w+.42,.24,depth+.42,mass,4)
    x+=side*w*.09;d-=depth*.09;w*=.75;depth*=.71;y+=base;h-=base
  }
  b.box(x,y,d,w,h,depth,tint,6+style,0,.57)
  b.box(x,y+h,d,w+.56,.39,depth+.56,mass,0,2)
  const head=h+y+.39
  const crown=!near&&h>68&&style!==0&&form<5
  if(!crown){
    const enclosure=(r()-.5)*.35
    b.box(x+w*enclosure,head,d+depth*.11,w*(.26+.17*r()),1.2+r()*1.28,depth*.26,tone(mass,.82),4)
  }
  if(crown){
    b.box(x,head,d,w*.76,9.75,depth*.8,tint,7)
    b.box(x,head+9.75,d,w*.54,6.5,depth*.57,tint,7)
    b.box(x,head+16.25,d,w*.55,1.65,depth*.58,mass)
    b.box(x,head+17.9,d,.47,12,.47,steel)
  }
  if(style===2||style===3&&form===7){
    // Solid stair-and-lift core with a narrow recessed window, rooftop
    // overrun and a continuous vertical shadow joint against the glazing.
    const side=Math.sign(x),front=x-side*w/2,z=d+depth*(form%2?.233:-.21)
    const rise=h+(form%3)*1.625+.5
    b.box(front,y,z,3.81,rise,depth*.221,mass,4,1,.62)
    b.box(front,y+rise,z,3.96,.34,depth*.225,tone(mass,1.14),4)
    b.box(front-side*1.92,y,z-.51,.125,rise-.36,1.28,gray(.68),7)
    if(near)for(let j=0;j<3;j++){
      b.box(front-side*1.91,y,z+.64+j*.47,.13,rise-.24,.115,tone(mass,.57))
    }
  }
  if(!near&&h>=32&&form>=5&&style!==2){
    const side=Math.sign(x),wing=3.25*Math.floor(.63*h/3.25)
    b.box(x-side*w*.42,y,d+depth*.13,w*.36,wing,depth*.59,tone(tint,.93),style===0?7:6,1,.58)
    b.box(x-side*w*.42,y+wing,d+depth*.13,w*.37,.42,depth*.60,mass)
  }
  if(near){
    const out=Math.sign(x),service=x-out*(w*.5-3.4)
    const units=1+Math.floor(r()*3)
    for(let i=0;i<units;i++){
      const z=d+depth*.32-i*3.1
      b.box(service,head,z,2.7,.28,2.73,steel)
      b.box(service,head+.28,z,2.97,1.82,2.68,tone(rim,.82),4)
      b.box(service,head+2.1,z,3.09,.14,2.78,rim)
      b.box(service-out*1.49,head+.42,z,.085,1.44,2.38,gray(.285))
      b.box(service-out*1.54,head+.42,z,.06,1.44,.13,gray(.59))
    }
    b.box(service,head,d-depth*.21,4.1,1.36,6.85,gray(.57),4)
    b.box(service,head+1.36,d-depth*.21,4.28,.17,7.05,gray(.74))
    for(let k=0;k<8;k++)b.box(service-out*2.07,head+.17+k*.13,d-depth*.21,.15,.066,6.18,gray(.27))
    for(const h of [-1,1]){
      b.box(service,head+1.53,d-depth*.21+h*1.6,2.1,.37,2,gray(.44))
      b.box(service,head+1.9,d-depth*.21+h*1.6,1.48,.07,1.49,gray(.19))
    }
    if(r()<.63||h>32){
      const mast=2.12+2.9*r(),p=d-depth*.38
      b.box(x,head,p,.14,mast,.14,steel)
      b.box(x,head+mast,p,.064,1.36,.064,steel)
      b.box(x,head+mast-.47,p,1.24,.063,.064,steel)
      if(r()>.55)b.box(x+1.5,head,p,.077,mast-.24,.077,steel)
    }
    if(h>46){
      b.box(x,head,d,.23,9,.23,steel)
      b.box(x,head+9,d,.29,.42,.29,[2,.19,.09])
    }
    const side=Math.sign(x)
    // Services, a recessed ground storey and a mechanical floor.
    const front=x-side*w*.5
    b.box(front,y+.18,d,.36,4.22,depth+.2,gray(.72),7)
    b.box(front,y+4.35,d,2.34,.36,depth+.48,rim,4,2)
    for(let offset=1;offset<depth;offset+=4.8){
      b.box(front-side*.57,y,d-depth*.5+offset,.49,4.38,.5,gray(.58),4)
    }
    if(h>37){
      b.box(front,y+25.4,d,.33,2.72,depth+.01,ink)
      for(let v=0;v<7;v++)b.box(front-side*.28,y+25.85+v*.34,d,.28,.15,depth,gray(.5))
    }
    if(style===0||style===3){
      for(let k=1;k<h/3.25;k++){
        b.box(x,y+3.25*k-.075,d,w+.29,.145,depth+.29,tone(mass,.94),4,2)
        if(style===3&&k%2===1)b.box(x-side*(w*.5+.41),y+3.25*k,d,1.3,.81,depth*.48,steel,0,2)
      }
    }else{
      for(let j=-.5;j<.52;j+=.2)b.box(x-side*w*.5,y,d+j*depth,.46,h,.5,mass)
      b.box(x+side*w*.22,y,d+depth*.5,2.4,h,.8,mass,4)
      if(style===2)for(let k=2;k<h/3.25-1;k+=2){
        const place=d+.31*depth
        b.box(front-side*.71,y+k*3.25,place,1.55,.18,3.85,gray(.77),0,2)
        b.box(front-side*1.36,y+k*3.25+.19,place,.085,.75,3.72,steel)
        b.box(front-side*1.36,y+k*3.25+.94,place,.105,.07,3.82,rim)
      }
    }
    if(style===1&&h>45&&!setback){
      b.box(x+w*.25,y,d+depth*.16,w*.61,h+6.5,depth*.64,tone(tint,.869),7)
      b.box(x+w*.25,y+h+6.5,d+depth*.16,w*.615,.46,depth*.65,mass,4)
    }
    if(style!==0&&r()>.5)b.box(x-side*(w*.5+.15),y,d+.28*depth,.51,h,2.8,tone(mass,.79),4)
  }
}
function vegetation(b,f,s,h,depth,height,r,kind,level=0){
  const [x,,d]=b.point(h*depth,0,s)
  if(kind===0){
    const cell=r()*4|0,u=(cell%2)*.5,v=Math.floor(cell/2)*.5
    const light=.82+r()*.26
    const tint=[light*(1.04+r()*.18),light*.946,light*(.92+r()*.19)]
    const base=level-height*.03
    const w=height*(.445+.11*r())
    // Crossed sheets with a fixed base and a second independently shaded crown.
    const twist=(r()-.5)*1.52
    for(let i=0;i<2;i++){
      const a=twist+i*1.57,dx=w*Math.cos(a),dd=w*Math.sin(a)
      const l=i?.499:.001
      f.q([x-dx,base,d-dd],[x+dx,base,d+dd],[x+dx,base+height,d+dd],[x-dx,base+height,d-dd],tone(tint,.51),2,[u+l,v+.001,u+.5-l,v+.499],i?tone(tint,.92):tint)
    }
    return
  }
  const row=kind===0?0:(kind===1?1:2),j=row===0?(r()*9|0):(r()*3|0)
  const w=height*(row===0?.37+r()*.14:.22)
  const base=level-.09*height
  const u=j/9,v=1-row/3,light=.86+r()*.28
  for(let i=0;i<(depth<25?3:2);i++){
    const a=(1.17*i+r()*.43)-.17,dx=w*Math.cos(a),dd=w*Math.sin(a),y=base+height
    const tint=[light*.92,light,light*.89]
    f.q([x-dx,base,d-dd],[x+dx,base,d+dd],[x+dx,y,d+dd],[x-dx,y,d-dd],tone(tint,.53),0,[u+.0015,v-.332,u+.1097,v-.002],tint)
  }
}
// Highway structure at y=0. The public realm is below it, with trees rooted in
// continuous verge strips beside the lower road, never on the bridge or ramps.
function avenue(b,f,n,z,h,r){
  const s=n*S,green=z.kind==='park',midtown=z.id===0
  const ground=green?-5.8:-11.5
  // Close the deck to the pier caps and provide continuous bearing for the
  // lamps, gantries and barrier backs. All sections meet on the road spline.
  for(let k=0;k<S;k+=6){
    const face=(u,y,v,t,c)=>b.q(b.point(h*u,y,s+k),b.point(h*u,y,s+k+6),
      b.point(h*v,t,s+k+6),b.point(h*v,t,s+k),c,4,[k,0,k+6,Math.hypot(u-v,y-t)])
    face(9.2,-.03,10.42,-.03,gray(.54))
    face(10.42,-.03,10.42,-.74,gray(.47))
    face(10.42,-.74,8.6,-1.22,gray(.29))
    face(8.6,-1.22,0,-1.22,gray(.24))
  }
  const strip=(lo,hi,y,color,mode=0)=>b.q(b.point(h*lo,y,s),b.point(h*lo,y,s+S),
    b.point(h*hi,y,s+S),b.point(h*hi,y,s),color,mode,[0,s%960,hi-lo,s%960+48])
  strip(0,13,ground,gray(.355));strip(13,26,ground,[.31,.35,.20],10)
  strip(26,39,ground,gray(.29));strip(39,45,ground,gray(.57),4);strip(45,300,ground,gray(.36))
  for(const k of [26.16,38.84])strip(k,k+.1,ground+.01,gray(.76))
  for(const k of [12,36]){
    const foot=b.point(h*6.5,ground,s+k)
    b.box(...foot,1.4,-ground-.48,2.45,gray(.59),4)
    b.box(foot[0],-1.46,foot[2],6,1.18,3.25,gray(.53),4)
  }
  if(z.kind==='port'){
    if(h<0)harbour(b,s,z)
    else cargo(b,s,z,r)
    return
  }
  const planted=green||midtown&&h<0||!midtown&&h===(z.index<5?-1:1)
  if(planted){
    const trees=green?3:midtown?4:2
    for(let k=0;k<trees;k++){
      const sid=s+(k+.25+.5*r())*S/trees
      const height=(green?8.23:midtown?15.06:12.2)+.92*Math.sin(sid*.086)+r()*2.68
      vegetation(b,f,sid,h,19.5+r()*4.23,height,r,0,ground)
    }
    for(let k=0;k<5;k++) vegetation(b,f,s+k*9+4,h,15.3,1.55+r()*.61,r,0,ground)
    for(let k=0;k<42;k++){
      const [x,y,d]=b.point(h*(16.7+r()*.86),ground-.03,s+k*1.1)
      const size=.63+r()*.47
      f.q([x-.34,y,d+.69],[x+.34,y,d-.69],[x+.34,y+size,d-.69],[x-.34,y+size,d+.69],gray(.42),1,plain,[.83,.94,.68])
    }
  }
  for(const offset of [7,31]){
    const foot=b.point(40.65*h,ground,s+offset)
    b.box(...foot,.123,8.4,.123,steel)
    b.box(foot[0]-h*.83,ground+8.4,foot[2],1.76,.12,.2,steel)
    b.box(foot[0]-h*1.75,ground+8.39,foot[2],.7,.12,.35,rim)
    for(let k=0;k<2;k++){
      const sid=s+offset+k*12
      const a=b.point(43.3*h,ground,sid)
      b.box(...a,2.45,.28,3.25,gray(.48),4)
      vegetation(b,f,sid,h,43.3,5.3+r()*.7,r,0,ground+.22)
      for(const side of [-1,1]){
        const m=b.point(26*h,ground,sid+side*3.6)
        b.box(...m,.16,.2,4.6,gray(.58),4)
      }
    }
  }
  // Consistent street frontage. Setbacks, storey heights and parcel spacing are
  // district-specific, with lower office wings along the approach to the river.
  const i=z.index
  if(midtown){
    // The first long ribbon-window office has a clear foreground and two
    // lower neighbouring wings. Keep the opposite avenue open to the river.
    const parcel=h>0?[
      null,[79,30,36,5,0],[93,31,34,6,0],[74,42,45,9,0],
      [89,32,36,6,3],null,[68,27,32,10,1],[77,39,41,8,0],
      [94,25,24,6,2],[71,31,39,6,0],null
    ][i]:i===7?[97,22,27,13,1]:i===8?[88,27,33,7,3]:null
    if(parcel){
      const [setback,w,length,floors,style]=parcel
      const [x,,d]=b.point(h*setback,ground,s+24)
      building(b,x,ground,d,w,floors*3.25,length,r,style)
    }
  }else if((!green||i%3===1)&&i%5!==0){
    const floors=green?5+(i%4):7+((i*7+z.id+h)%9)
    const setback=green?83:64+(i%3)*7
    const [x,,d]=b.point(h*setback,ground,s+24)
    building(b,x,ground,d,23+r()*7,floors*3.25,28+r()*14,r,(i+z.id+1+h)%4)
  }
}
function overpass(b,s){
  const [x,,l]=b.point(0,0,s)
  b.box(x,6.43,l,106,1.47,12,gray(.61),4,2)
  for(const k of [-1,1]){
    b.box(x+k*11.84,-11.5,l,2.17,18.1,11,gray(.615),4)
    b.box(x+k*48.4,-11.5,l,3.2,18.1,11,gray(.58),4)
    b.box(x,7.83,l+k*5.84,105,.92,.37,rim,4,2)
    b.box(x,7.05,l+k*6,105,.28,.27,steel,0,2)
  }
  for(let i=-5;i<6;i+=2)b.box(x,6.10,l+i,48,.43,.74,gray(.32),0,2)
}
const containerPaint=[
  [.515,.224,.171],[.34,.409,.417],[.263,.331,.403],[.619,.578,.505],
  [.478,.197,.128],[.334,.407,.343],[.582,.279,.206],[.302,.367,.38]
]
// Nominal 40 ft containers. A few details on the two exposed faces carry
// across stacked rows without drawing the frame on every hidden wall.
function container(b,x,y,d,c,detail=false){
  const width=2.44,length=11.79,height=2.56
  b.box(x,y,d,width,height,length,c,12,1,.87)
  if(!detail)return
  const edge=tone(c,1.20),rod=tone(rim,.77),side=x-width*.5-.043,end=d+length*.5+.052
  const strip=(a,v,w,h,tint)=>b.q([side,y+v,d+a],[side,y+v,d+a+w],
    [side,y+v+h,d+a+w],[side,y+v+h,d+a],tint)
  const door=(a,v,w,h,tint)=>b.q([x+a,y+v,end],[x+a+w,y+v,end],
    [x+a+w,y+v+h,end],[x+a,y+v+h,end],tint)
  for(const u of [-5.88,5.756])strip(u,0,.124,height,edge)
  strip(-5.756,.024,11.512,.113,tone(c,.61))
  strip(-5.756,2.447,11.512,.105,edge)
  strip(4.207,1.829,1.109,.36,rod)
  strip(4.207,1.661,.518,.081,rim)
  strip(-5.482,2.054,.416,.21,[.814,.622,.227])
  door(-.044,0,.088,height,ink)
  for(const q of [-.931,-.325,.325,.931])door(q,.111,.068,2.316,rod)
  door(-.19,1.915,.135,.36,rim)
  for(const u of [-4.24,1.63]){
    const xx=side+.013
    b.q([xx,y+2.431,d+u],[xx,y+2.431,d+u+.23],[xx,y+1.426,d+u+.137],
      [xx,y+1.735,d+u+.102],tone(c,.681),0,plain,tone(c,.954))
  }
}
function freighter(b,s,off,dir){
  const [x,,d]=b.point(-off,0,s)
  const p=(u,y,v)=>[x+u,-8.7+y,d+v*dir]
  const box=(u,y,v,w,h,l,c,m=0)=>b.box(...p(u,y,v),w,h,l,c,m)
  const line=(a,v,w,c)=>b.beam(p(...a),p(...v),w,c,4)
  const hull=[.153,.215,.246],rust=[.409,.197,.139],cream=[.745,.724,.665],glass=[.122,.196,.217]
  const outline=[[-5,-31],[-6.35,-27],[-6.35,18],[-5.54,24],[-3.22,29],
    [0,33],[3.22,29],[5.54,24],[6.35,18],[6.35,-27],[5,-31]]
  const rise=v=>3.73+.107*Math.max(0,v-18)
  for(let i=0;i<outline.length;i++){
    const [u,v]=outline[i],[U,V]=outline[(i+1)%outline.length]
    const a=rise(v),A=rise(V)
    b.q(p(u*.92,-.45,v*.94),p(U*.92,-.45,V*.94),p(U*.978,.837,V*.976),p(u*.978,.837,v*.976),ink,0,plain,rust)
    b.q(p(u*.978,.837,v*.976),p(U*.978,.837,V*.976),p(U,A,V),p(u,a,v),ink,0,plain,hull)
    b.q(p(u,a,v),p(U,A,V),p(U,A+.143,V),p(u,a+.143,v),steel)
    b.q(p(u,a,v),p(U,A,V),p(0,3.73,0),p(0,3.73,0),gray(.296))
  }
  // Accommodation block aft, wrap-around wheelhouse and bridge wings.
  box(0,3.73,-21.1,10.94,5.04,10.74,cream)
  for(const y of [5.93,8.414]){
    box(0,y,-21.1,11.49,.226,11.22,steel)
    for(let k=-3;k<=3;k++){
      box(k*1.385,y-1.02,-15.675,.844,.563,.168,glass)
      box(5.488,y-1.02,-21.1+k*1.371,.167,.563,.822,glass)
    }
  }
  box(0,8.744,-19.12,13.67,.303,5.75,cream)
  box(0,9.047,-19.12,9.45,1.26,5.05,glass)
  for(let k=-4;k<=4;k++)box(k*1.124,9.05,-16.579,.148,1.26,.114,cream)
  box(0,10.307,-19.12,10.07,.314,5.64,cream)
  box(0,10.621,-19.12,3.04,.691,2.1,steel)
  line([0,11.26,-19.12],[0,16.21,-19.12],.194,steel)
  for(const y of [13.31,14.75])line([-2.19,y,-19.12],[2.19,y,-19.12],.129,steel)
  box(0,16.21,-19.12,.288,.294,.276,[1.772,.335,.167])
  box(0,8.77,-24.17,3.17,1.72,3.13,hull)
  box(0,10.49,-24.17,3.17,1.57,3.13,rust)
  box(0,12.06,-24.17,3.17,.712,3.13,ink)
  box(0,3.73,3,10.86,.536,36.28,steel)
  for(let i=0;i<3;i++)for(let j=0;j<4;j++)for(let k=0;k<(i===2?1:2);k++){
    const [cx,cy,cz]=p(2.565*(j-1.5),4.266+k*2.585,-9+i*12)
    container(b,cx,cy,cz,containerPaint[(j*3+i+k+off)%8])
  }
  for(const sign of [-1,1]){
    line([5.973*sign,4.68,-28],[5.973*sign,4.68,18],.088,cream)
    for(let k=-27;k<=18;k+=5)line([5.973*sign,3.73,k],[5.973*sign,4.68,k],.099,cream)
  }
  line([0,4.06,23],[0,11.21,23],.214,steel)
  line([0,10.31,23],[0,5.11,30],.079,steel)
}
function harbour(b,s,z){
  const p=(x,y,d)=>b.point(-x,y,s+d)
  const band=(a,y,A,Y,c,mode,top=c)=>b.q(p(a,y,0),p(a,y,S),p(A,Y,S),p(A,Y,0),c,mode,
    [s%960,a,s%960+S,a+Math.hypot(A-a,Y-y)],top)
  // Shaded water under the wharf opens onto the shipping channel.
  band(14,-11.53,14,-5.75,gray(.234),4)
  band(14,-5.75,20,-5.75,gray(.503),4)
  band(20,-5.75,20,-11.53,gray(.485),4,gray(.215))
  band(20,-8.7,27,-8.7,[.148,.184,.204],11,[.317,.338,.356])
  band(27,-8.7,211,-8.7,[.317,.338,.356],11,[.371,.397,.423])
  band(211,-8.7,216,-8.7,[.371,.397,.423],11,[.193,.221,.25])
  band(216,-11.53,216,-5.75,gray(.281),4,gray(.517))
  band(216,-5.75,227,-5.75,gray(.474),4)
  band(227,-5.75,227,-11.53,gray(.347),4)
  for(let j=4;j<S;j+=8){
    b.box(...p(19.38,-5.75,j),.32,.42,.34,steel)
    b.box(...p(19.38,-5.33,j),.39,.12,.61,ink)
    b.box(...p(20.15,-8.68,j),.62,2.32,.82,ink)
  }
  if(z.index===1||z.index===5)barge(b,s+24,-1,75,.97)
  if(z.index===3)freighter(b,s+24,109,-1)
  if(z.index===7)freighter(b,s+24,68,1)
  if(z.index===0||z.left===1){
    const end=z.index===0?0:S
    b.q(p(14,-11.52,end),p(227,-11.52,end),p(227,-5.75,end),p(14,-5.75,end),gray(.36),4,[0,0,213,5.77])
  }
}
// Quayside cranes have a fixed rear girder and a hinged open lattice jib.
// Stowed booms clear the yard. A lowered boom carries its own travelling hoist.
function dockCrane(b,s,index,r){
  const [x,,d]=b.point(54,0,s+24)
  const p=(u,y,v)=>[x+u,y,d+v]
  const box=(u,y,v,w,h,l,c)=>b.box(...p(u,y,v),w,h,l,c,0,2)
  const strut=(a,v,w,c)=>b.beam(a,v,w,c,4)
  const paint=tone([.478,.236,.174],.925+r()*.17)
  const faded=tone(paint,1.16),oxide=tone(paint,.636),rope=gray(.227)
  const rise=index===3?.91:index%3===2?0:1.12+.23*r()
  const length=rise===0?25:index===3?19.4:23.45
  const co=Math.cos(rise),sn=Math.sin(rise)
  const jib=(u,v,q)=>p(-5-u*co+q*sn,13.9+u*sn+q*co,1.59*v)
  for(const h of [-1,1]){
    for(const k of [-1,1]){
      const A=p(k*7.41,-2.91,h*6.87),B=p(k*4.77,13.95,h*4.02)
      box(k*7.41,-3.93,h*6.87,1.92,1.183,4.69,steel)
      strut(A,B,1.469,paint)
      strut(p(k*6.56,2.71,h*5.916),p(k*4.77,13.91,-h*4.02),.315,oxide)
    }
    box(0,3.09,h*5.82,13.44,.916,.645,paint)
    box(0,13.41,h*4.06,11.08,1.534,1.246,paint)
    strut(p(-4.7,14.71,h*3.85),p(-1.12,24.825,h*2.32),.766,paint)
    strut(p(6.69,14.71,h*1.56),p(-1.12,24.825,h*2.32),.586,oxide)
    strut(p(-1.12,24.81,h*2.32),p(15.43,14.91,h*1.55),.136,rope)
    strut(p(-1.12,24.81,h*2.32),jib(length-.41,h,1.727),.119,rope)
    if(!rise)strut(p(-1.12,24.81,h*2.32),jib(length*.54,h,1.727),.113,rope)
    // Each triangular brace spans one open bay, with cross-ties at the joints.
    for(const q of [0,1.727])strut(jib(0,h,q),jib(length,h,q),.419,paint)
    for(let j=0;j<10;j++){
      const u=j*length/10,t=(j+1)*length/10
      strut(jib(u,h,j%2?1.727:0),jib(t,h,j%2?0:1.727),.182,j%3?paint:oxide)
      if(j%2===0)strut(jib(u,h,0),jib(u,h,1.727),.185,faded)
      if(h===1&&j%2===0)strut(jib(u,-1,0),jib(u,1,0),.211,oxide)
    }
    strut(jib(length,h,0),jib(length,h,1.727),.418,paint)
    strut(jib(length,-1,h>0?0:1.727),jib(length,1,h>0?0:1.727),.462,faded)
  }
  box(-1.12,24.49,0,.945,.84,5.65,paint)
  box(-1.12,25.33,0,.269,.311,.31,[1.21,.184,.08])
  box(-4.79,13.74,0,1.17,1.428,8.37,paint)
  box(4.87,13.79,0,1.36,1.453,8.37,paint)
  box(5.49,13.728,0,21.37,1.211,3.39,paint)
  box(5.47,14.937,0,21.43,.145,4.02,faded)
  box(12.31,15.082,0,6.22,2.78,3.87,[.519,.458,.411])
  box(12.31,17.862,0,6.53,.195,4.18,steel)
  box(15.199,11.563,0,2.427,2.168,4.069,gray(.269))
  for(let i=0;i<5;i++)box(10.326,15.446+i*.25,1.973,1.772,.136,.093,ink)
  const hook=rise?-1.79:-18.514
  box(hook,13.082,0,3.253,.79,4.375,steel)
  box(hook-.624,11.012,1.259,2.417,2.07,1.694,[.207,.267,.274])
  box(hook-.624,10.822,1.259,2.603,.198,1.885,rim)
  for(const k of [-1,1]){
    box(hook-.624+k*1.147,11.02,2.127,.132,2.124,.114,rim)
    b.beam(p(hook+k*.971,13,-1.24),p(hook+k*.971,13,1.24),.57,oxide,8)
    for(const h of [-1,1])strut(p(hook+k*.971,13,h*.926),p(hook+k*.744,8.731,h*1.123),.091,rope)
  }
  box(hook,8.245,0,2.231,.51,5.581,[.582,.427,.182])
}
function cargo(b,s,z,r){
  // Continuous apron follows the road at chunk boundaries. Reserve the two
  // crane rails behind the stacked boxes and a clear service lane in front.
  const p=(x,y,d)=>b.point(x,y,s+d)
  for(const edge of [22,79])b.q(p(edge,-11.52,0),p(edge,-11.52,S),p(edge,-3.93,S),p(edge,-3.93,0),gray(.31),4,[0,0,S,7.59],gray(.48))
  b.q(p(22,-3.93,0),p(22,-3.93,S),p(79,-3.93,S),p(79,-3.93,0),gray(.395),4,[0,0,S,57])
  if(z.index===0||z.left===1){
    const d=z.index===0?0:S
    b.q(p(22,-11.52,d),p(79,-11.52,d),p(79,-3.93,d),p(22,-3.93,d),gray(.395),4,[0,0,57,7.59])
  }
  // Keep both crane bogies on the straight rail section, then blend back
  // to the curved wharf before the next batch.
  for(const rail of [46.59,61.41]){
    const tie=(u,v)=>{
      const pt=p(rail+u,-3.88,v)
      if(v>0&&v<S)pt[0]=rail+u
      return pt
    }
    for(const [a,c] of [[0,13],[13,35],[35,S]])b.q(tie(-.213,a),tie(-.213,c),tie(.213,c),tie(.213,a),ink)
  }
  const [x,,d]=p(32,0,24)
  for(let j=0;j<4;j++){
    const exposed=r()>.69?1:0
    for(let row=exposed;row<4;row++){
      const tiers=2+Math.floor(2.64*r())
      for(let k=0;k<tiers;k++){
        const c=containerPaint[Math.floor(r()*containerPaint.length)]
        container(b,x+2.608*row,-3.93+2.585*k,d+18-j*12,tone(c,.921+.155*r()),row===exposed)
      }
    }
  }
  if(z.index>0&&z.left>1&&z.index!==6)dockCrane(b,s,z.index,r)
}
function chunk(n,mat){
  const z=zone(n),s=n*S,group=new T.Group(),b=new Batch(s+24),f=new Batch(s+24),r=random(Math.imul(532193,n+123)^75485774)
  lane(b,z,n)
  if(z.kind==='tunnel')tunnel(b,f,n,z,{building,vegetation,random})
  else if(z.kind==='bridge')bridge(b,f,n,z,{building,vegetation,random})
  else{
    for(const h of [-1,1]){
      lamppost(b,s+6,h);lamppost(b,s+30,h)
      avenue(b,f,n,z,h,r)
      for(let j=0;j<3;j++){
        if(z.kind==='port'&&j<(h<0?2:1))continue
        if((z.id===0||z.kind==='park')&&j===0)continue
        const dist=h*(j*61+(z.kind==='bridge'?148:128)+r()*10)
        const landmark=z.id===0&&j===1&&(h<0?z.index===5||z.index===8:z.index===6)
        const floors=z.id===0?4+Math.floor(r()*4)+(landmark?12:0):5+Math.floor((z.kind==='city'?27:14)*r()**2)
        const [x,,d]=b.point(dist,0,s+r()*6+21)
        building(b,x,z.kind==='bridge'?-5:z.kind==='park'?-5.8:-11.5,d,r()*17+21,3.25*floors,22+r()*15,r,r()*4|0,false)
      }
    }
    if(z.id!==0&&z.index%4===2&&z.kind==='city')overpass(b,s+20)
    if(((z.index===1&&z.id!==0)||z.index===7)&&z.kind!=='bridge')gantry(b,n,(z.id+1)%12)
  }
  b.surface(group,mat.main);f.surface(group,mat.foliage)
  group.name=z.kind+'_'+n
  return group
}
export async function createWorld(scene){
  const mat=await materials(scene),pool=new Map()
  let last=null,lastView=0
  function sync(s,detail){
    const center=Math.floor(s/S),count=detail==='Eco'?12:16
    if(last===center&&lastView===count)return
    last=center;lastView=count
    const tail=detail==='Eco'?8:11
    for(const [i,g] of pool)if(i<center-tail||i>center+count){
      scene.remove(g);for(const obj of g.children)obj.geometry.dispose()
      pool.delete(i)
    }
    for(let i=center-tail;i<=center+count;i++)if(!pool.has(i)){
      const g=chunk(i,mat);pool.set(i,g);scene.add(g)
    }
  }
  const uniforms=mat.uniforms
  scene.fog=new T.FogExp2(0xd2d0c9,.00315)
  let shadow=0,darkness=0
  function resetLight(p){
    darkness=zone(Math.floor(p.s/S)).kind==='tunnel'?1:0
    shadow=clamp(1-lighting(p.s,p.x)[0])
  }
  function update(dt,p,quality,angle=0){
    sync(p.s,quality)
    const off=road(p.s),n=Math.floor(p.s/S),z=zone(n)
    for(const [i,g] of pool){
      const abs=i*S+24
      g.position.set(road(abs)-off,0,p.s-abs)
      const reflect=Math.abs(i-n)<=3
      for(const mesh of g.children){
        const pad=mesh.material===mat.foliage?1.2:.01 // include maximum wind sway
        mesh.layers.mask=reflect?1|probeFaces(mesh.geometry.boundingBox,g.position.x-p.x,-probeHeight,g.position.z,pad):1
      }
    }
    const visible=p.s-n*S,under=z.kind==='tunnel'
    darkness=follow(darkness,under?1:0,7,dt)
    shadow=follow(shadow,clamp(1-lighting(p.s,p.x)[0]),16,dt)
    const rain=p.rain||0
    uniforms.rain.value=rain
    uniforms.flash.value=p.flash||0
    uniforms.mist.value=(quality==='Eco'?.00392:.00267)*(1+rain*.91)
    scene.fog.density=uniforms.mist.value
    scene.fog.color.setRGB(.621-.378*rain,.605-.317*rain,.58-.22*rain)
    uniforms.tunnel.value=darkness
    uniforms.beam.value=darkness
    uniforms.playerX.value=p.x
    uniforms.brake.value=p.brake
    uniforms.lamps.value=p.lights?1:0
    uniforms.advance.value=p.s
    uniforms.clock.value=p.time
    mat.sun.intensity=1.66*(1-.83*darkness)*(1-1.05*shadow)*(1-.68*rain)
    mat.fill.intensity=(1.03-.54*darkness)*(1-.4*rain)
    scene.environmentIntensity=(.89-.49*darkness)*(1-.45*shadow)*(1-.27*rain)
    scene.environmentRotation.y=.88+slope(p.s)
    return darkness
  }
  return {update,pool,mat,resetLight}
}
