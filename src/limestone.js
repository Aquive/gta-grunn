// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/limestone.ts, aangepast voor GTA Grunn
// Letterlijke port (TS → JS); cache-sleutels heten hier 'Grunn …'. Voor onze generatorgevels (natuursteen) en de
// natuursteenplaten van de gebakken panden staat dezelfde verwering als functie in src/lib/metselwerk.js.
import { DoubleSide, MeshStandardMaterial } from 'three';

// The landmark meshes are authored in metres. Align the limestone beds across the
// stepped buttresses, giving both street elevations continuous courses.
export function limestoneMaterial(cladding = false) {
  const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.84, side: DoubleSide });
  mat.customProgramCacheKey = () => (cladding ? 'Grunn cladding' : 'Grunn limestone');
  mat.onBeforeCompile = (shader) => {
    const point = 'varying vec3 masonryPosition;\n';
    shader.vertexShader =
      point +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n masonryPosition=position;');
    shader.fragmentShader =
      point +
      (cladding ? '#define CUT_PANELS\n' : '') +
      `
    float stoneSeed(vec2 q){
      vec3 p=fract(q.xyx*vec3(.1071,.1211,.0923));
      p+=dot(p,p.yzx+32.68);
      return fract((p.x+p.y)*p.z);
    }
    float stain(vec2 q){
      vec2 f=smoothstep(0.,1.,fract(q)), k=floor(q);
      return mix(mix(stoneSeed(k),stoneSeed(k+vec2(1.,0.)),f.x),
                 mix(stoneSeed(k+vec2(0.,1.)),stoneSeed(k+vec2(1.)),f.x),f.y);
    }
    ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    vec3 wall=masonryPosition;
    vec2 side=vec2(wall.x+wall.z,wall.y);
    float detail=1.-smoothstep(.032,.21,length(fwidth(side)));
    if(vColor.r>.178 && vColor.r>vColor.b) {
      #ifdef CUT_PANELS
      vec2 course=side*vec2(.831,2.24);
      #else
      vec2 course=side*vec2(1.62,3.8);
      #endif
      course.x+=stoneSeed(vec2(floor(course.y),17.));
      vec2 gap=abs(fract(course)-.5);
      float mortar=max(smoothstep(.467,.512,gap.x),smoothstep(.426,.498,gap.y));
      float shade=stoneSeed(floor(course));
      #ifdef CUT_PANELS
      diffuseColor.rgb*=vec3(1.057,1.08,1.103)*(1.+.118*(shade-.5)-.148*mortar*detail);
      #else
      float weather=stain(side*vec2(1.36,.41))*.56+stain(side*3.)*.25+stain(side*7.4)*.19;
      float age=1.-smoothstep(.05,2.1,wall.y+1.3*(weather-.6));
      diffuseColor.rgb*=mix(vec3(.85,.89,.95),vec3(1.17,1.14,1.12),smoothstep(.18,.85,weather));
      diffuseColor.rgb*=mix(vec3(1.),vec3(.46,.51,.42),age*.7);
      diffuseColor.rgb*=1.+detail*(.3*(shade-.5)-.27*mortar+.23*(stoneSeed(floor(side*44.))-.5));
      #endif
    } else if(vColor.b>vColor.r && vColor.r>.04) {
      diffuseColor.rgb*=1.+detail*.29*(stoneSeed(floor(side*vec2(3.1,5.6)))-.5);
    }
    #ifdef CUT_PANELS
    // At oblique angles the dark blue glazing picks up the sky.
    if(vColor.b>vColor.r*1.35 && vColor.r<.15 && wall.y>0.) {
      vec3 eye=normalize(vViewPosition);
      float grazing=1.-abs(dot(eye,normalize(vNormal)));
      diffuseColor.rgb+=vec3(.078,.104,.129)*(.16+grazing*grazing);
    }
    #endif
    `,
      );
  };
  return mat;
}
