import { Vector3 } from 'three';

// Integrate the two diode arrays directly into the original transparent lens.
// No second pass or camera-facing geometry, including in water reflections.
const installed = new WeakMap();
export function rearOptics(body) {
  const glass = body.getObjectByName('Material_15').material;
  if (installed.has(glass)) return installed.get(glass);
  const signal = { value: new Vector3(1, 0, 0) };
  const prev = glass.onBeforeCompile;
  const key = glass.customProgramCacheKey();
  glass.customProgramCacheKey = () => key + ':rear-optics-2';
  glass.onBeforeCompile = function (shader, renderer) {
    prev.call(this, shader, renderer);
    shader.uniforms.uRearSignal = signal;
    shader.vertexShader = 'varying vec3 vRearLens;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      // Centres measured in rosso.glb's unrotated Shell vertex coordinates.
      vRearLens = vec3(abs(position.x)-.759959, position.y-.583561, position.z+2.015731);`
    );
    shader.fragmentShader = 'varying vec3 vRearLens;\nuniform vec3 uRearSignal;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', `
      {
        // Light guide in the annular space between 47 mm and 79 mm radii.
        vec2 q = vRearLens.xy;
        float radial = length(q)-.0635;
        float face = 1.-smoothstep(.002,.008,abs(vRearLens.z));
        float pixel = max(length(dFdx(q)),length(dFdy(q)));
        float angle = atan(q.y,q.x)*(22./6.28318530718);
        float gate = fract(angle+.5)-.5;
        vec2 offset = vec2(gate*.018135,radial);
        float aa = clamp(.58*pixel,.00025,.005);
        float hot = 1.-smoothstep(.004-aa,.0045+aa,length(offset));
        // Fade the individual emitters to their mean brightness at distance.
        hot = mix(hot,.35*exp(-radial*radial*78000.),smoothstep(.0045,.011,pixel));
        float band = 1.-smoothstep(.005-aa,.010+aa,abs(radial));
        float mist = exp(-abs(radial)*83.-abs(vRearLens.z)*54.);
        float running = uRearSignal.x;
        float brake = uRearSignal.y;
        float wet = uRearSignal.z;
        // Narrow concentric prisms in the red acrylic catch light even when off.
        // Fade them before their pitch falls below two screen pixels.
        float resolve = 1.-smoothstep(.0015,.0045,pixel);
        float prism = sin(radial*960.)*resolve;
        outgoingLight *= 1.+face*(.09*prism-.24*smoothstep(.008,.015,abs(radial)));
        float level = .56*running + 2.45*brake;
        vec3 halo = vec3(.31,.003,.0006)*mist*(1.+.38*wet);
        vec3 guide = vec3(.91,.013,.002)*band*(1.+.055*prism);
        vec3 diode = vec3(1.79,.15,.036)*hot;
        // The varying lens opacity must not modulate the powered emitters.
        outgoingLight += (halo+face*(guide+diode))*level/max(.1,diffuseColor.a);
      }
      #include <opaque_fragment>`);
  };
  glass.needsUpdate = true;
  const update = (lit, pedal = 0, rain = 0) => {
    signal.value.set(lit ? 1 : 0, pedal, rain);
  };
  installed.set(glass, update);
  return update;
}
