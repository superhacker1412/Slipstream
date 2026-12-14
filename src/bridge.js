// Two independent cable-stayed spans, one continuous roadway and waterfront.
// Like lane(), these meshes are baked into the existing 48 m scenery batches.
const S=48, water=-8.7, quay=-5.52
const steel=[.233,.238,.238], iron=[.154,.164,.166], graphite=[.114,.123,.124]
const white=[.797,.789,.754], concrete=[.682,.664,.635], shadow=[.389,.379,.363]
const cable=[.523,.532,.542], socket=[.49,.49,.48], sides=[-1,1]
const tint=(c,f)=>[f*c[0],f*c[1],f*c[2]]
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]

function deck(b,s,h){
  const p=(d,x,y)=>b.point(h*x,y,s+d)
  // Structural slab and narrowing outside face, exposed from the river.
  for(let i=0;i<48;i+=8){
    const j=i+8
    b.q(p(i,9.22,-.037),p(j,9.22,-.037),p(j,14.13,-.037),p(i,14.13,-.037),shadow,4,[i,0,j,4.91])
    b.q(p(i,14.13,-.66),p(j,14.13,-.66),p(j,14.13,-.037),p(i,14.13,-.037),steel,4,[i,0,j,.623],shadow)
    b.q(p(i,10.1,-2.7),p(j,10.1,-2.7),p(j,14.13,-.66),p(i,14.13,-.66),graphite,4,[i,0,j,4],steel)
    b.q(p(i,0,-2.7),p(j,0,-2.7),p(j,10.1,-2.7),p(i,10.1,-2.7),graphite)
  }
  // Exposed bearing plates under the two horizontal rails from lane().
  for(let i=0;i<48;i+=4){
    b.box(...p(i,9.545,.62),.194,.046,.242,iron)
  }
  // A short, straight light head is characteristic of the river crossing.
  const [x,,d]=p(8,10.13,0)
  b.box(x,-.048,d,.338,.48,.314,steel)
  b.beam([x,.39,d],[x,10.34,d],.149,steel,6,.092)
  b.box(x-h*.384,10.236,d,.87,.138,.301,iron,0,2)
  b.box(x-h*.419,10.211,d,.681,.025,.235,[1.01,.975,.886],0,2)
}

// Each pier is a splayed concrete blade with bevelled edges and a tapered
// anchor zone. The short steel ferrules and stay share exactly the same axis.
function tower(b,s){
  const [x,,d]=b.point(0,0,s)
  const axis=y=>12.54-.033*y
  const thick=y=>1.447-.0122*y
  const deep=y=>1.796-.0103*y
  const octagon=[[-1,-.78],[-.76,-1],[.76,-1],[1,-.78],[1,.78],[.76,1],[-.76,1],[-1,.78]]
  for(const h of sides){
    const face=(i,y)=>{
      const [u,v]=octagon[i%8]
      return [x+h*(axis(y)+u*thick(y)),y,d+v*deep(y)]
    }
    for(let i=0;i<8;i++){
      const shade=[.811,.966,.89,.74,.859,1.012,.924,.71][i]
      b.q(face(i,-2.65),face(i+1,-2.65),face(i+1,44.4),face(i,44.4),
        tint(concrete,shade*.84),4,[0,.19,1.74,47.24],tint(concrete,shade*1.05))
    }
    const foot=x+h*axis(0),cap=x+h*axis(44.4)
    b.box(foot,-11,d,4.58,8.31,6.27,shadow,4,1,.62)
    b.box(foot,-9.42,d,6.8,2.28,10.34,[.335,.336,.321],4)
    b.box(foot,-7.21,d,6.91,.234,10.45,shadow,4)
    b.box(foot,-2.79,d,4.11,.83,5.39,shadow,4)
    b.box(foot,-.041,d,3.21,1.153,4.19,[.553,.534,.498],4)
    b.box(foot,1.109,d,3.25,.204,4.21,concrete)
    b.box(cap,44.39,d,1.89,.212,2.73,concrete,0,2)
    b.box(cap,44.602,d,.55,.338,.739,steel)
    b.box(cap,44.94,d,.242,.29,.298,[1.316,.086,.047])
    // Narrow formwork joints follow the taper, including on the inner face
    // visible as the driver passes the pylon.
    for(let y=3.4;y<44;y+=4.05){
      for(const i of [1,5,7]){
        const edge=(k,t)=>{
          const p=face(k,t)
          if(i===7)p[0]-=h*.018
          else p[2]+=(i===1?-1:1)*.018
          return p
        }
        b.q(edge(i,y),edge(i+1,y),edge(i+1,y+.037),edge(i,y+.037),tint(shadow,i===7?.81:1.22))
      }
    }
    for(const dir of sides){
      for(let i=0;i<10;i++){
        const y=42.74-1.936*i
        const length=111-9.86*i
        const anchor=b.point(h*12.157,.433,s+dir*length)
        const pin=[x+h*axis(y),y,d-dir*(deep(y)-.12)]
        const meters=Math.hypot(anchor[0]-pin[0],anchor[1]-pin[1],anchor[2]-pin[2])
        b.beam(anchor,pin,.159,cable,5)
        b.beam(anchor,mix(anchor,pin,.65/meters),.389,steel,5,.36)
        b.beam(anchor,mix(anchor,pin,1.83/meters),.336,socket,5,.233)
        b.beam(pin,mix(pin,anchor,.81/meters),.291,shadow,4,.218)
        b.box(anchor[0],-.054,anchor[2],.696,.592,1.128,shadow,4)
      }
    }
  }
  // Match the two horizontal ties at roughly one sixth and halfway up.
  for(const [y,height] of [[6.88,1.93],[21.55,2.47]]){
    const w=2*axis(y+height)
    b.box(x,y,d,w,height,2.109,tint(concrete,.932),4,2,.918)
    b.box(x,y+height-.081,d,w,.11,2.185,concrete,0,2)
    for(const h of sides){
      const start=x+h*(axis(y)-thick(y)+.07),end=start-h*1.41
      b.q([start,y-.735,d-1],[start,y-.735,d+1],[end,y,d+1],[end,y,d-1],shadow)
      for(const side of sides){
        const z=d+side*1
        b.q([start,y-.735,z],[end,y,z],[end,y+.016,z],[start,y+.016,z],tint(concrete,.863))
      }
    }
  }
}

function bank(b,f,s,h,r,vegetation,building){
  // This shore sits well back from the deck. Below the skyline are real
  // waterline, stone quay, loading apron, buildings and tree-lined promenade.
  const p=(u,x,y)=>b.point(h*x,y,s+u)
  const strip=(a,y,A,Y,color,mode,top=color)=>{
    b.q(p(0,a,y),p(48,a,y),p(48,A,Y),p(0,A,Y),color,mode,[0,a,48,A+Y-y],top)
  }
  const surface=[.308,.355,.384]
  strip(0,water,14,water,[.132,.159,.176],11,[.167,.19,.21])
  strip(14,water,27,water,[.167,.19,.21],11,surface)
  strip(27,water,147,water,surface,11,[.369,.4,.413])
  strip(147,water,171,water,[.369,.4,.413],11,[.207,.242,.256])
  strip(171,water-.3,171,quay,[.181,.183,.181],4,[.356,.34,.319])
  strip(171,quay,179,quay,[.489,.467,.444],4)
  strip(179,quay,196,quay,[.307,.345,.24],10)
  strip(196,quay,397,quay,shadow,4)
  strip(170.88,quay-.3,170.88,quay+.085,shadow,4,concrete)
  for(let i=0;i<48;i+=12){
    b.box(...p(i+2,170.61,water-.27),.744,3.117,.84,steel)
    b.box(...p(i+2,171.5,quay),.652,.57,.585,iron)
    if(vegetation&&r()>.19)vegetation(b,f,s+i+3+r()*6,h,184+7*r(),4.6+7.6*r(),r,0,quay)
  }
  if(!building)return
  const block=(x,depth,w,length,floors,style)=>{
    const [u,,v]=p(depth,x,quay)
    building(b,u,quay,v,w,3.25*floors,length,r,style,false)
  }
  if(r()>.23)block(214+5*r(),24,20+8*r(),28+13*r(),2+Math.floor(3*r()),r()<.6?2:0)
  block(263+11*r(),23,25+14*r(),27+10*r(),4+Math.floor(8*r()),r()*4|0)
  const high=r()>.74
  block(326,24,20+11*r(),23+14*r(),high?19+Math.floor(8*r()):6+Math.floor(8*r()),r()<.76?1:2)
  if(!high&&r()<.5)block(367,22,24,32,16+Math.floor(7*r()),3)
}

// A shallow-draught cargo barge, modelled below the sightline rather than as
// a billboard. Raked bow, wheelhouse, decks, glazing, funnel and cargo hatches.
export function barge(b,s,h,distance,scale){
  const [x,,z]=b.point(h*distance,water,s)
  const p=(u,y,v)=>[x+h*u*scale,water+y*scale,z+h*v*scale]
  const box=(u,y,v,w,H,d,c,m=0)=>b.box(...p(u,y,v),w*scale,H*scale,d*scale,c,m)
  const line=(u,y,v,U,Y,V,w,c)=>b.beam(p(u,y,v),p(U,Y,V),w*scale,c,4)
  const rust=[.492,.233,.165],hull=[.181,.214,.224],glass=[.159,.211,.238]
  const shell=[[-19,-4.4],[13,-4.4],[19,-3.61],[23,-1.39],[23,1.39],[19,3.61],[13,4.4],[-19,4.4],[-21,3.34],[-21,-3.34]]
  for(let i=0;i<shell.length;i++){
    const [u,v]=shell[i],[U,V]=shell[(i+1)%shell.length]
    const high=a=>1.82+.56*Math.max(0,(a-13)/10)
    b.q(p(u*.93,-.48,v*.91),p(U*.93,-.48,V*.91),p(U*.97,.462,V*.96),p(u*.97,.462,v*.96),iron,0,undefined,rust)
    b.q(p(u*.97,.462,v*.96),p(U*.97,.462,V*.96),p(U,high(U),V),p(u,high(u),v),graphite,0,undefined,hull)
    b.q(p(u,high(u),v),p(U,high(U),V),p(U,high(U)+.128,V),p(u,high(u)+.128,v),shadow)
  }
  box(0,1.58,0,38,.239,8.42,hull)
  box(19.83,1.58,0,3.77,.482,4.67,hull)
  box(-14.5,1.82,0,7.01,2.23,6.47,white)
  box(-14.5,4.05,0,7.43,.23,6.88,iron)
  box(-14.5,4.28,0,5.28,1.08,5.3,white)
  box(-14.5,5.36,0,5.68,1.075,5.55,glass)
  box(-14.5,6.435,0,5.914,.22,5.882,white)
  for(const t of sides){
    for(let i=0;i<=4;i++)box(-17.26+1.38*i,5.36,2.787*t,.093,1.082,.075,white)
    box(-14.5,2.71,3.238*t,5.8,.676,.047,glass)
    line(-20,2.57,4.07*t,16,2.57,4.07*t,.082,white)
    for(let i=-19;i<=16;i+=5)line(i,1.82,4.07*t,i,2.59,4.07*t,.074,white)
  }
  box(-18.83,1.82,1.63,1.17,3.75,1.17,iron)
  box(-18.83,5.57,1.63,1.17,.76,1.17,rust)
  box(-18.83,6.33,1.63,1.17,.29,1.17,graphite)
  line(-14.75,6.64,0,-14.75,10.08,0,.121,steel)
  line(-14.75,8.78,-1.43,-14.75,8.78,1.43,.107,steel)
  box(-14.75,10.07,0,.25,.21,.25,[1.143,.325,.138])
  for(let i=0;i<4;i++){
    const u=-6.9+i*6.38
    box(u,1.82,0,6.19,.98,6.92,i%2?rust:shadow,12)
    box(u,2.8,0,6.31,.19,7.05,shadow)
  }
}

export function bridge(b,f,n,z,{building,vegetation,random}={}){
  const s=S*n,r=random?random(Math.imul(n+517,87583)):()=>.5
  for(const h of sides){
    deck(b,s,h)
    bank(b,f,s,h,r,vegetation,building)
    if(z.index===0||z.left===1){
      const d=z.index===0?s:s+48
      const p=(u,y)=>b.point(h*u,y,d)
      b.q(p(0,-11.52),p(171,-11.52),p(171,quay),p(0,quay),iron,4,[0,0,171,6],shadow)
      b.q(p(171,-11.52),p(397,-11.52),p(397,quay),p(171,quay),iron,4,[0,0,226,6],shadow)
      const end=d+(z.index===0?1.9:-1.9)
      b.box(...b.point(6.5*h,-9.38,end),2.72,6.41,3.82,shadow,4)
      b.box(...b.point(6.5*h,-3.03,end),4.38,.36,4.11,steel)
      b.box(...b.point(6.5*h,-2.71,end),4.7,.06,4.16,iron)
    }
  }
  if(z.index===2||z.left===3)tower(b,s+24)
  if(z.index===3)barge(b,s+23,-1,78,.99)
  if(z.index===5)barge(b,s+26,1,105,.78)
  if(z.index===8)barge(b,s+19,-1,125,.88)
}
