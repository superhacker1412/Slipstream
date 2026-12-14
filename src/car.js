import * as THREE from 'three';
import { rearOptics } from './optics.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Adapted from the player's local 2014 Ferrari LaFerrari by Ddiaz Design.
// Complete attribution and license in assets/player/CREDITS.txt.
const {clamp,smoothstep,lerp} = THREE.MathUtils;
const turn = Math.PI * 2;

function registration(body) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 224;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#101012'; ctx.fillRect(0,0,1024,224);
  const gold = ctx.createLinearGradient(0,0,0,224);
  gold.addColorStop(0,'#ffd263'); gold.addColorStop(.4,'#ffe179'); gold.addColorStop(1,'#e5ad3b');
  ctx.fillStyle = gold; ctx.fillRect(11,10,1002,204);
  ctx.fillStyle = '#1946a3'; ctx.fillRect(11,10,83,204);
  ctx.fillStyle = '#fff4cb';
  for(let k = 0; k<12; k++) {
    const a = k * turn / 12;
    ctx.beginPath(); ctx.arc(52+Math.cos(a)*26,53+Math.sin(a)*26,3.4,0,turn); ctx.fill();
  }
  ctx.textAlign='center'; ctx.textBaseline = 'middle'; ctx.font='bold 60px Arial'; ctx.fillText('I',52,161);
  ctx.font='bold 180px "Arial Narrow", Arial, sans-serif';
  const handle='@Morax_Hub';
  // Light and shade at the edges of the stamped lettering.
  ctx.fillStyle='#fff0ac'; ctx.fillText(handle,553,115,810);
  ctx.fillStyle='#684923'; ctx.fillText(handle,549,110,810);
  ctx.fillStyle='#121212'; ctx.fillText(handle,551,112,810);
  for (const x of [107,997]) {
    ctx.fillStyle='#604b34'; ctx.beginPath(); ctx.arc(x,112,10,0,turn); ctx.fill();
    ctx.fillStyle='#c9c9c3'; ctx.beginPath(); ctx.arc(x-1,110,7,0,turn); ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(.535,.119,.017),
    new THREE.MeshStandardMaterial({color:0x131315,roughness:.43,metalness:.38}));
  frame.name='Rear_Registration';
  frame.scale.x=.93;
  frame.position.set(0,.433,2.366);
  frame.rotation.x=-.045;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(.528,.115),
    new THREE.MeshStandardMaterial({map:texture,color:0xc8beaa,roughness:.48,metalness:.05,emissive:0x0a0704,emissiveMap:texture}));
  sign.position.z=.009; frame.add(sign); body.add(frame);
}

// Ground masks give a stable underbody shadow and optical falloff without one shadow map per light.
function groundMask(root,name,w,l,z,color,opacity,additive,alpha) {
  const nx=128, ny=256;
  const bytes=new Uint8Array(nx*ny*4);
  for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) {
    const x=((i+.5)/nx-.5)*w, depth=(.5-(j+.5)/ny)*l;
    const p=4*(j*nx+i);
    bytes[p]=bytes[p+1]=bytes[p+2]=255;
    bytes[p+3]=Math.round(clamp(alpha(x,depth),0,1)*255);
  }
  const tex=new THREE.DataTexture(bytes,nx,ny);
  tex.minFilter=THREE.LinearMipmapLinearFilter; tex.magFilter=THREE.LinearFilter;
  tex.generateMipmaps=true; tex.needsUpdate=true;
  const m=new THREE.MeshBasicMaterial({
    map:tex, transparent:true, depthWrite:false, color, opacity, toneMapped:false,
    blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,
    polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-2
  });
  const patch=new THREE.Mesh(new THREE.PlaneGeometry(w,l),m);
  patch.name=name; patch.rotation.x=-Math.PI/2; patch.position.set(0,.011,z);
  patch.renderOrder=additive?2:1;
  root.add(patch);
  return patch;
}

function roadIllumination(root) {
  groundMask(root,'Contact',4.45,7.34,0,0x050508,.995,false,(x,z)=>{
    x=Math.abs(x);
    const dz=z-.07;
    const distance=Math.hypot(Math.max(x-.77,0),Math.max(Math.abs(dz)-2.02,0));
    const base=.61*Math.exp(-distance*distance*7.5)+.34*Math.exp(-distance*distance*2.6);
    const wheels = Math.exp(-((x-.865)**2*23+(z+1.162)**2*10))
                 + Math.exp(-((x-.84)**2*18+(z-1.493)**2*10));
    return base + .56*wheels;
  });
  const lamps=groundMask(root,'Low_Beam',12,24,-13.55,0xe8eeff,.061,true,(x,z)=>{
    const d=12-z;
    const width=.48+d*.132;
    const plume=(Math.abs(x)-(.74+d*.035))/width;
    return smoothstep(d,0,1.9)*(1-smoothstep(d,3,23.7))*Math.exp(-plume*plume)
      *(1-smoothstep(Math.abs(x),4.8,6));
  });
  const stop=groundMask(root,'Stop_Reflection',4,2.7,3.06,0xff220e,.0,true,(x,z)=>{
    return Math.exp(-((Math.abs(x)-.76)**2*6.3+(z+.49)**2*2.62)) * smoothstep(z,-1.35,-.72);
  });
  return {lamps,stop};
}

// In a curved panel one screen pixel can see many cubemap texels. Integrate
// that angular footprint with the finish width authored for the 384px probe.
// Derive the continuous ray, never face UVs, so a cube seam cannot blow up LOD.
const probeFilter=`
float streetLod(vec3 ray,float finishMip){
  vec3 dx=dFdx(ray),dy=dFdy(ray),a=abs(ray);
  float side=float(textureSize(uRoadSky,0).x);
  float texels=.5*side/max(a.x,max(a.y,a.z));
  float spread=max(dot(dx,dx),dot(dy,dy))*texels*texels;
  float finish=exp2(finishMip)*(side/384.);
  return .5*log2(max(1.,finish*finish+min(spread,256.)));
}
`;

// Use the authored wheel atlas. This masks only the ceramic friction band, leaving
// the rotating drilled holes, lug nuts, hub, forged spokes and rubber unlit.
function wheelFinish(source,heat,film) {
  const m=source.clone();
  m.metalness=.64;
  m.roughness=.35;
  m.map.anisotropy=4;
  m.onBeforeCompile=shader=>{
    shader.uniforms.uDisc=heat;
    shader.uniforms.uRoadSky=film.uRoadSky;
    shader.uniforms.uCarRain=film.uCarRain;
    shader.vertexShader='varying vec3 vAxlePos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vAxlePos=position;');
    shader.fragmentShader='varying vec3 vAxlePos;\nuniform vec3 uDisc;\nuniform samplerCube uRoadSky;\nuniform float uCarRain;\n'+probeFilter+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        float axleRadius = length(vAxlePos.yz);
        float tire = smoothstep(.243,.264,axleRadius) * (1.-smoothstep(.11,.15,dot(diffuseColor.rgb,vec3(.3333))));
        float rotorSample = diffuseColor.r;
        diffuseColor.rgb *= mix(vec3(.52,.497,.463),vec3(.81),tire);
        roughnessFactor = mix(roughnessFactor,.78-.28*uCarRain,tire);
        diffuseColor.rgb *= 1.-.23*tire*uCarRain;
      `).replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor,.018,tire);
      `).replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        float d = distance(vMapUv,vec2(.50));
        float rotor = smoothstep(.119,.147,d)*(1.-smoothstep(.177,.211,d));
        rotor *= 1.0 - smoothstep(.035,.054,abs(vAxlePos.x));
        // Keep three rows of counterbored holes legible when the atlas reaches its
        // mip levels. Their pitch and radius follow the disc, not screen pixels.
        float footprint = max(fwidth(d),.00035);
        if(rotor>.0001) {
          float row=clamp(floor((d-.129)/.026),0.,2.);
          float ringRadius=.142+row*.026;
          float phase=atan(vMapUv.y-.5,vMapUv.x-.5)*.159154943;
          vec2 delta=vec2((fract(phase*15.+row*.265)-.5)*ringRadius*.418879,d-ringRadius);
          float drilled=smoothstep(.0044-.32*footprint,.0044+.45*footprint,length(delta));
          drilled=mix(drilled,1.,smoothstep(.008,.018,footprint));
          float track=1.-.20*smoothstep(.0,.012,abs(d-.163));
          rotor*=drilled*track*(.245+.065*rotorSample);
          diffuseColor.rgb*=mix(.16,1.,drilled);
        }
        totalEmissiveRadiance += uDisc*rotor*smoothstep(.03,.42,rotorSample);
      `).replace('#include <opaque_fragment>',`
        // Polish only the outer alloy, leaving the hub and hot rotor unchanged.
        float polish=smoothstep(.01,.045,abs(vAxlePos.x))*(1.-tire)*smoothstep(.018,.16,rotorSample);
        vec3 incidence=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float streetMip=streetLod(incidence,2.4);
        if(polish>.01){
          vec3 spoke=textureLod(uRoadSky,incidence,streetMip).rgb;
          outgoingLight=mix(outgoingLight,spoke*vec3(.72,.70,.67),.25*polish);
        }
        #include <opaque_fragment>
      `);
  };
  return m;
}

function setHeat(color,value) {
  const red=smoothstep(value,.19,.85);
  const amber=smoothstep(value,.56,1);
  color.setRGB(red*(1.16+2.2*amber),amber*amber*1.53+.071*red,.039*amber*amber);
}

// RG encodes the surface gradient of the meniscus. B is bead coverage, A the
// concentrated sky reflection at the edge. Build once, with periodic boundaries.
function rainFinish(){
  const size=512, pixels=new Uint8Array(size*size*4);
  for(let i=0;i<pixels.length;i+=4)pixels[i]=pixels[i+1]=128;
  let seed=0x608c0001;
  function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
  for(let drop=0;drop<1920;drop++){
    const x=random()*size, y=random()*size;
    const radius=.93+3.62*random()**2.8;
    const height=radius*(.85+random()*.39+(random()<.08?random()*2:0));
    const skew=(random()-.5)*.22;
    const reach=Math.ceil(Math.max(radius,height)*(1+Math.abs(skew))+1);
    for(let j=Math.floor(y)-reach;j<=y+reach;j++)for(let i=Math.floor(x)-reach;i<=x+reach;i++){
      const u=((i+.5-x)+skew*(j+.5-y))/radius;
      const v=(j+.5-y)/height;
      const d=u*u+v*v;
      if(d>=1) continue;
      const p=4*((j&(size-1))*size+(i&(size-1)));
      const cover=Math.min(1,(1-d)*radius*1.3);
      if(pixels[p+2]>cover*255)continue;
      const slope=cover*(.51+.44*d);
      pixels[p]=128+Math.round(u*127*slope);
      pixels[p+1]=128+Math.round(v*127*slope);
      pixels[p+2]=Math.round(cover*255);
      const glint=Math.max(0,1-6*((u+.19)**2+(v-.61)**2));
      pixels[p+3]=Math.round(255*glint*glint*cover);
    }
  }
  const tex=new THREE.DataTexture(pixels,size,size);
  tex.name='Hydrophobic clearcoat';
  tex.minFilter=THREE.LinearMipmapLinearFilter; tex.magFilter=THREE.LinearFilter;
  tex.generateMipmaps=true;tex.anisotropy=4;
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.needsUpdate=true;
  return {uCarBeads:{value:tex},uCarRain:{value:0},uRoadSky:{value:null}};
}

// One car-space projection per surface keeps the film attached when steering or
// switching cameras. Oblique coordinates naturally elongate beads down the doors.
function addRainFinish(shader,film){
  Object.assign(shader.uniforms,film);
  const vary='varying vec3 vFilmX, vFilmY;\nvarying float vFacingSky;\n';
  shader.vertexShader=vary+shader.vertexShader.replace('vCoach=position;',`
    vCoach=position;
    vFilmX=normalMatrix*vec3(1.,.47,0.);
    vFilmY=normalMatrix*vec3(0.,-.63,1.);
    vFacingSky=max(0.,normal.y);
  `);
  shader.fragmentShader=vary+'uniform sampler2D uCarBeads;\nuniform samplerCube uRoadSky;\nuniform float uCarRain;\n'+probeFilter+shader.fragmentShader
    .replace('#include <clearcoat_normal_fragment_maps>',`
      #include <clearcoat_normal_fragment_maps>
      vec2 waterRim=vec2(0.);
      if(uCarRain>.0001){
        vec2 projection=(vCoach.xz+vCoach.y*vec2(.47,-.63))*1.59;
        projection+=.014*sin(projection.yx*5.19+.7);
        vec4 bead=texture2D(uCarBeads,projection);
        float filmAmount=uCarRain*(.38+.62*vFacingSky)*smoothstep(.03,.41,vCoach.y);
        vec2 slopeUV=(bead.rg-vec2(128./255.))*2.;
        vec3 tilt=vFilmX*slopeUV.x+vFilmY*slopeUV.y;
        tilt-=normal*dot(tilt,normal);
        normal=normalize(normal+tilt*(.76*filmAmount));
        #ifdef USE_CLEARCOAT
          clearcoatNormal=normal;
        #endif
        waterRim=bead.ba*filmAmount;
        roughnessFactor*=1.-.24*filmAmount;
        diffuseColor.rgb*=1.-.048*filmAmount;
      }
    `)
    .replace('#include <opaque_fragment>',`
      #ifdef USE_ENVMAP
        outgoingLight=outgoingLight*(1.-.15*waterRim.x)+vec3(.77,.83,.9)*waterRim.y*envMapIntensity;
      #endif
      #include <opaque_fragment>
    `);
}

// The shell uses one common authored coordinate frame. Evaluate skirt, recess and
// diffuser occlusion there so highlights follow the HDRI while the cavities stay dark.
function coachFinish(material,variant,film) {
  const base=`
    float under=1.-smoothstep(.018,.48,vCoach.y);
    float rear=1.-smoothstep(-2.18,-1.72,vCoach.z);
    float diffuser=rear*(1.-smoothstep(.15,.36,vCoach.y));
    outgoingLight*=(1.-.57*under)*(1.-.59*diffuser);
  `;
  const treatment={
    paint:`
      vec3 viewDir=normalize(vViewPosition);
      vec3 incidence=inverseTransformDirection(reflect(-viewDir,normal),viewMatrix);
      float streetMip=streetLod(incidence,.27+.12*uCarRain);
      vec3 reflectedStreet=textureLod(uRoadSky,incidence,streetMip).rgb;
      float grazing=1.-clamp(dot(normal,viewDir),0.,1.);
      // A dielectric clear layer over coloured pigment. Its grazing
      // reflection replaces the base coat rather than bleaching the paint.
      float coat=.054+.946*pow(grazing,4.1);
      vec3 satin=totalDiffuse*vec3(.88,.82,.77);
      vec3 highlights=max(outgoingLight-totalDiffuse,vec3(0.));
      highlights=mix(highlights,vec3(dot(highlights,vec3(.299,.587,.114))),.27);
      float curve=smoothstep(.1,.95,vFacingSky);
      float lacquer=mix(coat,1.,.028+.084*curve+.035*uCarRain);
      vec3 baseCoat=satin+highlights*(.25-.14*curve);
      vec3 reflectedFilm=reflectedStreet*vec3(1.028,1.006,.98);
      outgoingLight=mix(baseCoat,reflectedFilm,lacquer);
      float tailShade=1.-smoothstep(-2.1,-1.3,vCoach.z);
      outgoingLight*=1.-tailShade*(1.-curve)*.28;
      // The undersides of the two flying buttresses receive red interreflection
      // from the channel floor. Restrict the tint to the inner walls of each duct.
      float duct=smoothstep(-1.84,-1.56,vCoach.z)*(1.-smoothstep(-1.27,-.88,vCoach.z));
      float wall=abs(vCoach.x)-(.774+.286*vCoach.z);
      duct*=1.-smoothstep(.012,.117,abs(wall));
      duct*=smoothstep(.57,.63,vCoach.y)*(1.-smoothstep(.665,.763,vCoach.y));
      outgoingLight*=mix(vec3(1.),vec3(.68,.47,.44),duct);
      float lip=1.-smoothstep(.06,.30,vCoach.y);
      outgoingLight*=mix(vec3(1.),vec3(.61,.63,.67),lip);
    `,
    canopy:`
      vec3 viewDir=normalize(vViewPosition);
      vec3 incidence=inverseTransformDirection(reflect(-viewDir,normal),viewMatrix);
      float streetMip=streetLod(incidence,.18);
      vec3 pane=textureLod(uRoadSky,incidence,streetMip).rgb;
      float deck=smoothstep(.36,.76,-vCoach.z);
      float fres=1.-clamp(dot(normal,viewDir),0.,1.);
      float rim=pow(fres,4.);
      // Preserve transmitted engine detail through the lightly smoked rear glass.
      float reflection=mix(.34,.9,deck);
      outgoingLight=mix(outgoingLight*vec3(.42,.52,.58),pane,mix(reflection,.99,rim));
      outgoingLight*=mix(vec3(.81,.91,.94),vec3(1.17,1.112,1.037),deck);
      diffuseColor.a=mix(mix(.49,.765,deck),.98,rim);
      if(deck>.95){
        // Pairs of black ferrules and steel cap screws, in metres on the engine lid.
        vec2 lid=vec2(abs(vCoach.x),-vCoach.z);
        float screw=min(distance(lid,vec2(.287,.666)),distance(lid,vec2(.159,1.498)));
        screw=min(screw,distance(lid,vec2(.114,1.734)));
        float radius=lid.y<1.1?.0105:.0145;
        float edge=max(.0004,fwidth(screw)*.56);
        float mount=1.-smoothstep(radius-edge,radius+edge,screw);
        float ring=1.-smoothstep(.0003,.0014+edge,abs(screw-.58*radius));
        vec3 cap=vec3(.007,.008,.009)+pane*(.017+.18*ring);
        outgoingLight=mix(outgoingLight,cap,mount);
        diffuseColor.a=mix(diffuseColor.a,1.,mount);
      }
    `,
    alloy:`
      vec3 viewDir=normalize(vViewPosition);
      vec3 incidence=inverseTransformDirection(reflect(-viewDir,normal),viewMatrix);
      float sideX=abs(vCoach.x);
      bool mirrorInsert=sideX>.89 && vCoach.y>.72 && vCoach.z>.56 && vCoach.z<.65;
      bool exhaustTip=vCoach.z< -1.91 && vCoach.y<.29 && sideX>.56;
      float streetMip=streetLod(incidence,mirrorInsert?.38:(exhaustTip?1.98:1.18));
      if(mirrorInsert){
        // The convex mirror's authored normals cover the full reflective insert.
        vec3 silver=textureLod(uRoadSky,incidence,streetMip).rgb;
        outgoingLight=mix(outgoingLight,silver*vec3(.83,.88,.89),.96);
      }else if(exhaustTip){
        // Each staggered tip has a rolled, drilled liner and a satin outer sleeve.
        float outer=step(.6976,sideX);
        vec2 pipe=vec2(sideX-mix(.6429,.7524,outer),vCoach.y-.19464);
        float radius=length(pipe);
        float depth=vCoach.z+mix(2.0914,2.0671,outer);
        float sleeve=(1.-smoothstep(.051,.057,radius))*(1.-smoothstep(.024,.118,depth));
        float inner=smoothstep(.036,.039,radius)*(1.-smoothstep(.044,.046,radius));
        float sector=atan(pipe.y,pipe.x)*(28./6.28318530718);
        float footprint=fwidth(sector);
        float bore=length(vec2((fract(sector)-.5)*.0092,radius-.0411));
        float holes=inner*(1.-smoothstep(.001,.00245,bore));
        holes=mix(holes,inner*.16,smoothstep(.27,.65,footprint));
        vec3 steel=textureLod(uRoadSky,incidence,streetMip).rgb;
        vec3 patina=mix(vec3(1.,.955,.895),vec3(.56,.49,.46),smoothstep(.003,.064,depth));
        vec3 tip=(.59*outgoingLight+.31*steel)*patina*(1.-.91*holes);
        outgoingLight=mix(outgoingLight,tip,sleeve*smoothstep(.035,.038,radius));
      }else{
        float polish=metalnessFactor*(1.-roughnessFactor);
        if(polish>.08){
          vec3 glint=textureLod(uRoadSky,incidence,streetMip).rgb;
          outgoingLight=mix(outgoingLight,glint*diffuseColor.rgb,.46*polish);
        }
      }
    `,
    roof:`
      vec3 eye=normalize(vViewPosition);
      vec3 incidence=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      float streetMip=streetLod(incidence,.25);
      vec3 gloss=textureLod(uRoadSky,incidence,streetMip).rgb;
      float glaze=.063+.91*pow(1.-clamp(dot(normal,eye),0.,1.),4.15);
      outgoingLight=mix(outgoingLight*.36,gloss,glaze);
    `,
    carbon:`
      vec3 eye=normalize(vViewPosition);
      vec3 incidence=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      float streetMip=streetLod(incidence,2.32);
      vec3 gloss=textureLod(uRoadSky,incidence,streetMip).rgb;
      float glaze=.023+.23*pow(1.-clamp(dot(normal,eye),0.,1.),4.6);
      outgoingLight=outgoingLight*vec3(.63,.61,.59)+gloss*glaze;
    `,
    lens:`
      vec3 eye=normalize(vViewPosition);
      vec3 incidence=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      float streetMip=streetLod(incidence,.28);
      vec3 glint=textureLod(uRoadSky,incidence,streetMip).rgb;
      float glaze=.09+.87*pow(1.-clamp(dot(normal,eye),0.,1.),4.45);
      float rearLens=1.-smoothstep(-1.85,-1.52,vCoach.z);
      outgoingLight=mix(outgoingLight*vec3(.47,.53,.57),glint,glaze);
      diffuseColor.a=mix(diffuseColor.a+.35*rearLens,.98,glaze);
    `,
    grille:`
      float vent=smoothstep(.41,.61,vCoach.y);
      outgoingLight*=.72-.29*vent;
    `,
    shell:''
  }[variant];
  material.customProgramCacheKey=()=> 'slipstream-finish-'+variant+(film?'-film':'');
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vCoach;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vCoach=position;');
    shader.fragmentShader='varying vec3 vCoach;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
      treatment+base+'\n#include <opaque_fragment>');
    if(film)addRainFinish(shader,film);
  };
}

// The driver's wheel is batched into the trim, switches and carbon meshes.
// Mark the existing islands once. Their pivot follows the inclined column in
// the shell's local frame, without separate draws or per-frame vertex uploads.
function steeringWheel(root) {
  const shell=root.getObjectByName('Shell');
  shell.updateMatrix();
  const local=shell.matrix.clone().invert();
  const pivot=new THREE.Vector3(-.325,.677,-.352).applyMatrix4(local);
  const axis=new THREE.Vector3(0,.277,.961).transformDirection(local);
  const rotation={value:new THREE.Matrix3()};
  const point=new THREE.Vector3(),matrix=new THREE.Matrix4();
  for(const id of [7,13,18]){
    const mesh=root.getObjectByName('Material_'+id);
    const position=mesh.geometry.attributes.position;
    const mask=new Uint8Array(position.count);
    // Separate the trim from the stationary column at the measured 4 mm gap.
    for(let i=0;i<mask.length;i++){
      const {x,y,z}=point.fromBufferAttribute(position,i).applyMatrix4(shell.matrix);
      if(Math.abs(x+.325)<.19 && y>.5 && y<.86 && z> (id===7?-.4:-.48) && z<-.26){
        mask[i]=1;
      }
    }
    mesh.geometry.setAttribute('steeringGrip',new THREE.BufferAttribute(mask,1));
    const m=mesh.material,prev=m.onBeforeCompile,key=m.customProgramCacheKey();
    m.customProgramCacheKey=()=>key+'-grip';
    m.onBeforeCompile=function(shader,renderer){
      prev.call(this,shader,renderer);
      shader.uniforms.uRackRotation=rotation;
      shader.uniforms.uRackPivot={value:pivot};
      shader.vertexShader='attribute float steeringGrip; uniform mat3 uRackRotation; uniform vec3 uRackPivot;\n'+shader.vertexShader
        .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nif(steeringGrip>.5) objectNormal=uRackRotation*objectNormal;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nif(steeringGrip>.5) transformed=uRackPivot+uRackRotation*(position-uRackPivot);');
    };
  }
  // A quick steering rack, just under two turns lock-to-lock.
  return steer=>rotation.value.setFromMatrix4(matrix.makeRotationAxis(axis,-steer*10));
}

export async function createCar() {
  const url=new URL('../assets/player/rosso.glb',import.meta.url);
  const {scene:root}=await new GLTFLoader().loadAsync(url.href);
  root.name='LaFerrari';
  const body=root.getObjectByName('Coachwork');
  const finish=id=>root.getObjectByName('Material_'+id).material;
  const head=finish(5),tail=finish(19),lens=finish(15);
  const paint=finish(4),trim=finish(6);
  const canopy=new THREE.MeshPhysicalMaterial()
  THREE.MeshStandardMaterial.prototype.copy.call(canopy,finish(17))
  root.getObjectByName('Material_17').material=canopy
  // UltraDrive gloss finish: pigment below a smooth, dielectric clearcoat.
  paint.color.setRGB(.328,.014,.007);
  paint.roughness=.42;
  paint.metalness=.02;
  paint.clearcoat=1;
  paint.clearcoatRoughness=.04;
  paint.ior=1.49;
  const film=rainFinish();
  coachFinish(paint,'paint',film);
  coachFinish(canopy,'canopy',film);
  coachFinish(trim,'roof',film);
  coachFinish(finish(7),'alloy',film);
  coachFinish(finish(8),'alloy',film);
  coachFinish(finish(16),'lens',film);
  coachFinish(lens,'lens',film);
  coachFinish(finish(12),'shell');
  coachFinish(finish(14),'grille');
  coachFinish(finish(18),'carbon',film);
  finish(14).roughness=.34;
  finish(18).normalScale.setScalar(.55);
  // Retain sky reflections and steering response without a transmission prepass.
  canopy.color.setRGB(.08,.145,.19);
  canopy.roughness=.12;
  canopy.opacity=.52;
  canopy.metalness=.12;
  canopy.clearcoat=1;canopy.clearcoatRoughness=.045;
  canopy.envMapIntensity=1.15;canopy.specularIntensity=.9;
  trim.roughness=.168;
  for(const id of [7,8,14,18]) {
    const m=finish(id);
    if(m.map)m.map.anisotropy=4;
  }
  for(const glass of [canopy,lens,finish(16)]) {
    glass.depthWrite=false;
    glass.forceSinglePass=true;
    glass.side=THREE.FrontSide;
  }
  for(const id of [4,6,8,9,18]) {
    root.getObjectByName('Material_'+id).castShadow=true;
  }
  registration(body);
  const setRear=rearOptics(body);
  const setSteeringWheel=steeringWheel(root);
  const {lamps,stop}=roadIllumination(root);
  const hot=[{value:new THREE.Color(0)},{value:new THREE.Color(0)}];
  const alloy=root.getObjectByName('Wheel_FL').material;
  const finishByAxle=hot.map(u=>wheelFinish(alloy,u,film));
  const wheels=['FL','FR','RL','RR'].map((label,n)=>{
    const hub=root.getObjectByName('Hub_'+label);
    const axle=root.getObjectByName('Axle_'+label);
    const tire=root.getObjectByName('Wheel_'+label);
    tire.material=finishByAxle[n>>1]; tire.castShadow=true;
    return {hub,axle,radius:hub.position.y,front:n<2};
  });
  const wheelbase=wheels[2].hub.position.z-wheels[0].hub.position.z;
  root.traverse(obj=>{
    if(!obj.isMesh||obj.material.transparent) return;
    obj.receiveShadow=true;
  });
  let pitch=0,roll=0,pitchV=0,rollV=0,heave=0,heaveV=0,roadPhase=0;
  function update(dt,state) {
    const speed=state.speed||0, accel=state.accel||0, g=state.lateralAcc||0;
    const rain=clamp(state.rain||0,0,1);
    film.uCarRain.value=rain;
    paint.clearcoatRoughness=.04-.012*rain;
    const brake=clamp(state.brake||0,0,1), steer=clamp(state.steer||0,-34*Math.PI/180,34*Math.PI/180);
    setSteeringWheel(steer);
    const bend=Math.tan(steer)/wheelbase;
    const travel=speed*clamp(dt,0,.12);
    const rearRoll=1-smoothstep(state.hand||0,.06,.95);
    const motion=smoothstep(Math.abs(speed),.1,7);
    for(const w of wheels) {
      const factor=1-w.hub.position.x*bend;
      // Ackermann steering and individual rolling distances about one turn
      // centre. Calipers turn with the hub, only the axle rolls.
      const angle=w.front?lerp(steer,Math.atan2(wheelbase*bend,factor),.85):0;
      w.hub.rotation.y=-angle;
      const path=w.front?factor/Math.cos(angle):factor*rearRoll;
      w.axle.rotation.x=(w.axle.rotation.x-travel*path/w.radius)%turn;
    }
    // Integrate load transfer on sprung parts only. Hubs remain in contact.
    roadPhase=(roadPhase+speed*dt*.35)%(turn*100);
    const pitchCmd=clamp(accel*.00162,-.018,.014);
    const rollCmd=clamp(g*.00238,-.034,.034);
    const heaveCmd=motion*.0014*(Math.sin(roadPhase)+.30*Math.sin(roadPhase*2));
    for(let t=Math.min(dt,.15);t>1e-7;t-=1/120) {
      const h=Math.min(t,1/120);
      pitchV+=((pitchCmd-pitch)*218-pitchV*19)*h;
      rollV+=((rollCmd-roll)*197-rollV*17.8)*h;
      heaveV+=((heaveCmd-heave)*780-heaveV*31)*h;
      pitch+=pitchV*h; roll+=rollV*h; heave+=heaveV*h;
    }
    const settle=smoothstep(Math.abs(speed),0,2.8);
    body.rotation.set(pitch*settle,0,roll*settle);
    body.position.y=heave*settle-.004*motion;
    const heat=clamp(state.heat||0,0,1);
    setHeat(hot[0].value,heat);setHeat(hot[1].value,heat*.90);
    const lit=state.lights!==false;
    const pedal=smoothstep(brake,.005,.32);
    setRear(lit,pedal,rain);
    head.emissiveIntensity=lit?3.25:.018;
    tail.emissive.setRGB(1,.007,.001);
    tail.emissiveIntensity=(lit?.365:.029)+pedal*(1.82+brake*1.21);
    lens.emissive.setRGB((lit?.031:0)+pedal*.28,.001,.0002);
    lamps.visible=lit;
    stop.visible=pedal>.015;
    stop.material.opacity=pedal*lerp(.045,.136,brake);
  }
  update(0,{lights:true});
  return {root,update,body,wheels,localSky:film.uRoadSky};
}
