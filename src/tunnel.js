// Cut-and-cover sections. Coordinates are in the same road frame as the lane
// mesh, including the approach walls which extend into the adjacent chunk.
const S=48
const metal=[.185,.186,.18], rail=[.282,.286,.28], cap=[.52,.52,.495]
const lamp=[2.96,1.46,.71], halo=[1.41,.737,.298]
const shade=(c,f)=>[c[0]*f,c[1]*f,c[2]*f]
const recess=[.077,.067,.058],steel=[.327,.279,.224],brass=[.557,.423,.262]

// Fan barrels follow the tunnel axis. Both ends have a rolled rim, a dark
// recessed intake and a motor hub so the rear camera sees a complete unit.
function ventilation(b,s){
  for(const x of [-1.52,1.52]){
    const p=(u,v,d)=>b.point(x+u,5.31+v,s+d)
    for(const d of [-1.31,1.31]){
      b.box(...p(0,.495,d),1.29,.12,.14,rail,0,2)
      for(const h of [-1,1])b.box(...p(h*.49,.07,d),.072,.69,.082,metal,0,2)
    }
    b.beam(p(0,0,-1.86),p(0,0,1.86),.94,steel,16)
    for(const h of [-1,1]){
      const d=h*1.86
      b.beam(p(0,0,h*1.24),p(0,0,h*1.38),.985,metal,16)
      b.beam(p(0,0,d),p(0,0,d+h*.19),1.005,rail,16,1.07)
      const point=(i,r,z)=>p(r*Math.cos(i*Math.PI/8),r*Math.sin(i*Math.PI/8),d+h*z)
      for(let j=0;j<16;j++){
        b.q(point(j,.535,.19),point(j+1,.535,.19),point(j+1,.443,.19),point(j,.443,.19),brass)
        b.q(point(j,.443,.19),point(j+1,.443,.19),point(j+1,.423,.01),point(j,.423,.01),metal,0,undefined,recess)
        b.q(point(j,.423,.01),point(j+1,.423,.01),point(j+1,.106,.025),point(j,.106,.025),recess)
        b.q(point(j,.106,.025),point(j+1,.106,.025),p(0,0,d+h*.084),p(0,0,d+h*.084),steel)
      }
    }
  }
}

// Door and illuminated escape pictogram are built in the local wall plane.
// All the frames and insets follow the bend, including the crash-bar reveal.
function escapeDoor(b,p,a){
  const at=(x,y,d)=>p(a+x,d,y)
  const panel=(x,y,w,h,d,c,top=c)=>b.q(at(x,y,d),at(x+w,y,d),at(x+w,y+h,d),at(x,y+h,d),c,0,undefined,top)
  panel(-1.07,1.061,2.14,2.65,9.568,metal,steel)
  panel(-.83,1.066,1.66,2.49,9.526,recess)
  panel(-.704,1.078,1.408,2.367,9.477,[.13,.213,.181],[.195,.386,.30])
  panel(-.238,2.364,.476,.691,9.434,metal)
  panel(-.192,2.411,.384,.594,9.404,[.11,.142,.125])
  panel(-.56,2.013,1.12,.14,9.426,recess)
  panel(-.55,2.044,1.1,.076,9.363,brass)
  panel(-.7,1.09,1.4,.251,9.416,metal,rail)
  for(const y of [1.47,2.25,3.13])panel(-.766,y,.117,.159,9.388,rail)
  const white=[1.13,1.24,1.076]
  panel(-.769,3.604,1.538,.667,9.492,recess)
  panel(-.721,3.651,1.442,.573,9.431,[.052,.716,.374])
  panel(-.556,3.713,.31,.46,9.397,white)
  panel(-.509,3.713,.211,.408,9.36,[.037,.37,.212])
  panel(-.04,3.9,.59,.073,9.392,white)
  for(const h of [-1,1]){
    const q=(x,y)=>at(x,3.936+y*h,9.354)
    b.q(q(.004,0),q(.216,.192),q(.128,.192),q(-.092,0),white)
  }
  b.box(...p(a,9.458,4.286),.345,.101,1.77,metal,0,2)
}

function bore(b,s,z){
  if(z.index%3===1)ventilation(b,s+18)
  for(let i=0;i<8;i++){
    const a=s+6*i,t=a+6
    const edge=Math.min(z.index*48+i*6,z.left*48-i*6-6)
    const daylight=1+.27*Math.max(0,1-edge/18)
    const patina=.971+.043*Math.sin(a*1.31)
    b.q(b.point(-4.95,6.04,a),b.point(4.95,6.04,a),b.point(4.95,6.04,t),b.point(-4.95,6.04,t),
      shade([.19,.164,.143],patina*daylight),4,[0,i*6,9.9,i*6+6])
    // Paired cable trays and their cross-ties leave the central jet fans clear.
    if(i%2===0)b.box(...b.point(0,5.934,a+.23),11.56,.127,.165,metal,0,2)
    for(const h of [-1,1]){
      const p=(d,x,y)=>b.point(h*x,y,d)
      // Identical cross-sections at every station, with no daylight slits
      // between the folded corner, the soffit and the walls on a bend.
      const band=(x,y,X,Y,color,top,mode=4,from=a,to=t)=>{
        b.q(p(from,x,y),p(to,x,y),p(to,X,Y),p(from,X,Y),color,mode,
          [from-a+6*i,y,to-a+6*i,y+Math.hypot(X-x,Y-y)],top)
      }
      const foot=shade([.252,.203,.164],daylight*patina)
      const wash=shade([.551,.408,.291],daylight*patina)
      // Sodium light reaches the upper lining. The footing stays in shadow.
      band(9.61,.76,9.61,4.37,foot,wash)
      band(9.61,4.37,9.61,5.05,[.388,.265,.17],[.325,.235,.178])
      band(9.61,5.05,8.58,6.04,[.272,.194,.125],[.238,.189,.151])
      band(8.58,6.04,6.41,6.04,[.238,.189,.151],[.39,.27,.153])
      band(5.87,6.04,4.95,6.04,[.36,.245,.14],[.192,.165,.142])
      band(6.41,6.04,5.87,6.04,[.135,.115,.097],metal,0)
      band(9.571,4.345,9.571,4.409,[.138,.111,.091],metal,0)
      band(9.585,1.1,9.585,1.15,metal,metal,0)
      band(9.558,4.49,9.558,4.578,recess,steel,0)
      band(9.532,4.675,9.532,4.795,metal,brass,0)
      band(9.504,4.327,9.504,4.87,metal,rail,0,a+.14,a+.24)
      band(9.57,1.15,9.57,4.342,metal,steel,0,a+.144,a+.19)
      band(3.41,6.04,3.41,5.847,metal,recess,0)
      band(3.41,5.847,3.78,5.847,steel,rail,0)
      band(3.78,5.847,3.78,6.04,recess,rail,0)
      band(3.354,5.81,3.825,5.81,metal,metal,0,a+.16,a+.3)
      band(3.354,6.04,3.354,5.81,rail,metal,0,a+.16,a+.3)
      band(3.825,6.04,3.825,5.81,rail,metal,0,a+.16,a+.3)
      // The entire luminaire follows local curvature. Only the aperture is
      // emissive, with a darker recess and a soft amber falloff on the lens.
      band(6.425,6.04,6.388,5.94,metal,[.124,.104,.094],0)
      band(5.855,6.04,5.892,5.94,metal,[.124,.104,.094],0)
      band(6.388,5.94,5.892,5.94,[.144,.122,.107],metal,0)
      band(6.351,5.925,6.304,5.903,halo,lamp,0,a+1.26,t-1.26)
      const lens=shade(lamp,patina*(z.id===10?.89:1))
      band(6.304,5.903,5.976,5.903,lens,lens,0,a+1.26,t-1.26)
      band(5.976,5.903,5.929,5.925,lamp,halo,0,a+1.26,t-1.26)
      // Recessed marker lights stay behind the highway crash barrier.
      b.box(...p(a+2.5,9.517,1.225),.17,.2,.5,[.169,.132,.106],0,2)
      b.box(...p(a+2.5,9.43,1.28),.05,.089,.38,[1.74,.96,.47],0,2)
      if(i===2&&z.index%2===1&&h===(z.index%4===1?1:-1))escapeDoor(b,p,a+4.39)
      if(i===5&&h===1){
        b.box(...p(a+1.86,9.53,1.16),.155,1.71,.82,[.236,.191,.16])
        b.box(...p(a+1.86,9.436,1.237),.047,1.55,.68,[.627,.19,.09])
        b.box(...p(a+1.86,9.408,2.18),.03,.38,.46,[.858,.754,.559])
        b.box(...p(a+1.86,9.48,2.94),.22,.17,.72,[.29,1.05,.56])
      }
    }
  }
}

function cut(b,f,s,dir,h,r,vegetation){
  // Leave the poles at x=9.95 and railing at x=9.56 on the near side of
  // the retaining wall. Its battered face rises towards the tunnel mouth.
  const p=(u,x,y)=>b.point(h*x,y,s-dir*u)
  const ht=u=>7.57-6.43*(u/40)**1.7
  const inner=10.37
  const crown=u=>inner+.148*ht(u)
  for(let u=0;u<40;u+=4){
    const v=u+4,a=ht(u),c=ht(v),x=crown(u),y=crown(v)
    const lo=[.33,.325,.306],top=[.463,.452,.434]
    b.q(p(u,inner,-.03),p(v,inner,-.03),p(v,y,c),p(u,x,a),lo,4,[u,.1,v,7.57],top)
    b.q(p(u,x,a),p(v,y,c),p(v,16.35,c),p(u,16.35,a),[.305,.355,.221],10,[u,0,v,5.2])
    b.q(p(u,16.35,-11.75),p(v,16.35,-11.75),p(v,16.35,c),p(u,16.35,a),lo,4,[u,0,v,12],top)
    b.q(p(u,x-.042,a-.19),p(v,y-.042,c-.19),p(v,y-.042,c+.026),p(u,x-.042,a+.026),rail,0,undefined,cap)
    b.q(p(u,9.22,-.03),p(v,9.22,-.03),p(v,inner,-.03),p(u,inner,-.03),metal)
    // Coping with weathering marks and an expansion joint at each pour.
    b.q(p(u,inner-.026,.08),p(u+.034,inner-.026,.08),p(u+.034,x-.034,a-.19),
      p(u,x-.034,a-.19),[.244,.241,.23])
    if(u%8===0){
      const depth=u+3.8
      b.box(...p(depth,10.32,1.198),.59,.234,.68,metal,0,2)
      b.box(...p(depth,10.018,1.217),.056,.131,.55,[1.61,1.195,.774],0,2)
    }
    if(vegetation&&u<36){
      const d=u+1.83
      vegetation(b,f,s-dir*d,h,13.72+r()*.79,u%8===0?2.9+2.04*r():1.64+r(),r,0,ht(d)-.13)
    }
  }
  b.q(p(40,inner,-11.75),p(40,16.35,-11.75),p(40,16.35,ht(40)),p(40,crown(40),ht(40)),rail,4,[0,0,6,8],cap)
}

function portal(b,f,s,dir,r,building,vegetation){
  const p=(x,y,d=0)=>b.point(x,y,s+dir*d)
  const upper=[.507,.491,.473],base=[.29,.286,.278]
  const face=(a,c,d,e,col=base,top=upper)=>b.q(p(a,c),p(d,c),p(d,e),p(a,e),col,4,[a,c,d,e],top)
  // Continuous face, including triangular closures at the haunches.
  face(-9.61,6.04,9.61,7.57,[.378,.37,.358])
  // The fascia projects beyond the slab. A continuous steel channel carries
  // the four open-lane indicators on the approach side of the tunnel.
  b.box(...p(0,6.058,-.081),17.32,.151,.228,[.252,.243,.229],4,2)
  b.box(...p(0,7.29,-.093),22.46,.114,.24,[.245,.239,.217],0,2)
  if(dir>0){
    b.box(...p(0,6.633,-.056),19.84,.085,.111,metal,0,2)
    for(const x of [-5.55,-1.85,1.85,5.55]){
      b.box(...p(x,6.258,-.171),1.046,.878,.28,rail,0,2)
      b.box(...p(x,6.31,-.343),.953,.777,.098,[.055,.067,.061],0,2)
      b.box(...p(x,7.083,-.379),1.094,.057,.317,metal,0,2)
      const light=[.167,1.528,.679]
      const led=(u,v)=>p(x+u,6.696+v,-.441)
      for(const h of [-1,1]){
        b.q(led(0,-.146),led(h*.055,-.091),led(h*.055,.266),led(0,.266),light)
        b.q(led(0,-.286),led(h*.278,-.008),led(h*.208,.062),led(0,-.146),light)
      }
    }
  }
  for(const h of [-1,1]){
    cut(b,f,s,dir,h,r,vegetation)
    face(9.61*h,-11.75,90*h,7.57)
    b.q(p(h*9.61,5.05),p(h*9.61,6.04),p(h*8.58,6.04),p(h*9.61,5.05),
      [.369,.357,.345],4,[0,0,1,1],[.378,.37,.358])
    // Thick concrete jamb and a weatherstrip below the cap of the retaining wall.
    b.box(...p(10.007*h,1.082,-.105),.683,6.178,.36,[.355,.341,.321],4,2,.69)
    b.box(...p(9.766*h,1.117,-.301),.108,5.944,.058,rail,0,2)
    b.q(p(h*8.6,6.04,-.113),p(h*9.61,5.061,-.113),
      p(h*9.61,5.272,-.113),p(h*8.6,6.251,-.113),rail,0,undefined,base)
    b.box(...p(9.96*h,1.32,-.323),.284,2.72,.062,metal,0,2)
    for(let i=0;i<5;i++){
      const y=1.394+i*.52
      b.q(p(h*9.84,y,-.397),p(h*10.08,y+.215,-.397),p(h*10.08,y+.451,-.397),
        p(h*9.84,y+.236,-.397),[.794,.655,.369])
    }
    b.q(p(h*9.61,1.23,-.012),p(h*11.52,1.23,-.012),p(h*11.52,1.261,-.012),p(h*9.61,1.261,-.012),rail)
    for(let j=0;j<4;j++){
      const x=h*(13.8+j*3.12)
      vegetation?.(b,f,s+dir*(2.74+r()*2),h,Math.abs(x),3.5+r()*3.7,r,0,7.55)
    }
    // The neighbouring towers are set back from the planted deck. There is
    // enough room from here to the next chunk for the full building depth.
    for(let j=0;j<2;j++){
      const [x,,d]=p(h*(37+j*31),0,25+3*r())
      building?.(b,x,7.57,d,22+4*r(),(j===0?7:11)*3.25+3.25*Math.floor(4*r()),24,r,j===0?1:0,false)
    }
  }
  // The top face of the deck and the cross-street railing continue past the
  // outer traffic lanes. The dark line under the cap suggests a drip groove.
  b.q(p(-90,7.57),p(90,7.57),p(90,7.57,48),p(-90,7.57,48),[.385,.372,.342],4,[0,0,180,48])
  b.box(...p(0,7.441,.23),48,.147,.66,[.36,.35,.334],4,2)
  for(const y of [7.746,8.149,8.49])b.box(...p(0,y,.265),48,.073,.078,rail,0,2)
  for(let x=-24;x<=24;x+=2)b.box(...p(x,7.57,.265),.078,.979,.079,metal)
  for(let x=-6;x<=6;x+=12){
    const [a,,d]=p(x,0,.82)
    b.beam([a,7.57,d],[a,12.92,d],.127,rail,5,.071)
    b.box(a,12.84,d,.31,.122,.82,metal,0,2)
    b.box(a,12.811,d,.237,.031,.665,[1.477,1.24,.968],0,2)
  }
  // Low mid-rise housing across the axis, behind the street and its lamps.
  for(const h of [-1,1]){
    const [x,,d]=p(h*13.48,0,36)
    building?.(b,x,7.57,d,16.42,(4+Math.floor(4*r()))*3.25,18,r,h<0?3:1,false)
  }
}

export function tunnel(b,f,n,z,{building,vegetation,random}={}){
  const s=n*S
  bore(b,s,z)
  if(z.index===0||z.left===1){
    const r=random?random(Math.imul(81611,n+438)):()=>.5
    if(z.index===0)portal(b,f,s,1,r,building,vegetation)
    if(z.left===1)portal(b,f,s+S,-1,r,building,vegetation)
  }
}
