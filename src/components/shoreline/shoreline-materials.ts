import * as THREE from "three";

const noise = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}
float wash(vec2 p) { return noise(p) * .57 + noise(p * 2.07) * .28 + noise(p * 4.13) * .15; }
`;

const surfaceVertex = `
attribute float flex;
attribute vec3 root;
uniform float uTime;
uniform float uWind;
uniform float uReeds;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vPaint;
varying vec2 vUv;
void main() {
  vec3 p = position;
  if (uReeds > .5) {
    float gust = uWind * (.7 + .3 * sin(root.x * .31 - uTime * .85 + root.z * .21));
    p.x += gust * flex * max(position.y - root.y, 0.0) * .34;
    p.z += gust * flex * .15;
  }
  vUv = uv;
  vPaint = color;
  vWorld = (modelMatrix * vec4(p,1)).xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld,1);
}`;

export function pigmentMaterial(hex: string, reeds = false, vertexColors = false) {
  return new THREE.ShaderMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    uniforms: {
      uBase: { value: new THREE.Color(hex) },
      uFog: { value: new THREE.Color("#a5ad9d") },
      uReeds: { value: Number(reeds) },
      uColored: { value: Number(vertexColors) },
      uTime: { value: 0 },
      uWind: { value: 0.3 },
    },
    vertexShader: surfaceVertex,
    fragmentShader: `
      ${noise}
      uniform vec3 uBase, uFog;
      uniform float uReeds, uColored;
      varying vec3 vWorld, vNormal, vPaint;
      varying vec2 vUv;
      void main() {
        vec3 weights = pow(abs(vNormal),vec3(4));
        weights /= max(.001,weights.x+weights.y+weights.z);
        float pigment = wash(vWorld.xz*6.0)*weights.y
          + wash(vWorld.xy*6.0)*weights.z + wash(vWorld.yz*6.0)*weights.x;
        float fleck = hash(floor(gl_FragCoord.xy));
        float light = dot(normalize(vNormal), normalize(vec3(-.5,1,.4))) * .5 + .5;
        vec3 base = mix(uBase, vPaint, uColored);
        vec3 ink = base * (.70 + light * .21 + pigment * .20);
        float edge = smoothstep(0.0,.18,vUv.x) * smoothstep(0.0,.18,1.0-vUv.x);
        ink *= mix(1.0, .54 + .36 * edge, uReeds);
        float dryBrush = smoothstep(.56,.8,pigment);
        float pooling = smoothstep(.51,.69,pigment);
        ink *= .77 + pigment * .31 + fleck * .18 - pooling * .12;
        ink += vec3(.025,.023,.014) * dryBrush * (1.0-uReeds);
        float distanceFog = 1.0-exp(-pow(max(0.0,length(cameraPosition-vWorld)-14.0) * .014,2.0));
        ink = mix(ink, uFog, min(.88,distanceFog));
        gl_FragColor = vec4(ink,1);
        #include <colorspace_fragment>
      }`,
  });
}

export function skyMaterial() {
  return new THREE.ShaderMaterial({
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uLow: { value: new THREE.Color("#cec3a3") },
      uHigh: { value: new THREE.Color("#aaa38a") },
    },
    vertexShader: `varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1);}`,
    fragmentShader: `${noise}
      uniform vec3 uLow,uHigh; varying vec2 vUv;
      void main(){
        float cloud = wash(vUv*vec2(9,6));
        vec3 c=mix(uLow,uHigh,smoothstep(.32,1.0,vUv.y)*.65+cloud*.12);
        c *= .95 + wash(vUv*230.0)*.07 + hash(floor(gl_FragCoord.xy))*.025;
        gl_FragColor=vec4(c,1);
        #include <colorspace_fragment>
      }`,
  });
}

export function mistMaterial(opacity: number) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uWind: { value: 0.3 }, uOpacity: { value: opacity }, uColor: { value: new THREE.Color("#c3c3ae") } },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1);}`,
    fragmentShader: `${noise}
      varying vec2 vUv;uniform float uTime,uWind,uOpacity;uniform vec3 uColor;
      void main(){
        float n=wash(vUv*vec2(9,3)+vec2(-uTime*.009,0));
        float edge=pow(sin(vUv.y*3.14159),2.0)*smoothstep(0.0,.12,vUv.x)*smoothstep(0.0,.12,1.0-vUv.x);
        gl_FragColor=vec4(uColor,edge*n*uOpacity*(.8+uWind*.2));
        #include <colorspace_fragment>
      }`,
  });
}

export function pondShader() {
  return {
    name: "PaintedPond",
    uniforms: {
      color: { value: new THREE.Color("#77817a") },
      tDiffuse: { value: null }, textureMatrix: { value: new THREE.Matrix4() },
      uTime: { value: 0 }, uWind: { value: 0.3 },
      uRipples: { value: Array.from({ length: 64 }, () => new THREE.Vector4(0,0,0,0)) },
    },
    vertexShader: `
      uniform mat4 textureMatrix; varying vec4 vReflection; varying vec3 vWorld;
      void main(){
        vReflection=textureMatrix*vec4(position,1);
        vWorld=(modelMatrix*vec4(position,1)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1);
      }`,
    fragmentShader: `
      ${noise}
      uniform sampler2D tDiffuse; uniform vec3 color; uniform float uTime,uWind;
      uniform vec4 uRipples[64]; varying vec4 vReflection; varying vec3 vWorld;
      void main(){
        vec2 p=vWorld.xz;
        float waves=sin(p.y*10.0+p.x*.7-uTime*.9)*.32+sin(p.y*19.0-p.x*1.3+uTime*.5)*.16;
        vec2 disturbance=vec2(0); float crest=0.0;
        for(int i=0;i<64;i++){
          if(uRipples[i].w<=0.0)continue;
          vec2 d=p-uRipples[i].xy; float radius=length(d);
          float front=radius-uRipples[i].z;
          float envelope=exp(-abs(front)*32.0)*uRipples[i].w;
          float wave=sin(front*60.0)*envelope;
          disturbance+=normalize(d+vec2(.0001))*wave*.007;
          crest+=envelope*.55;
        }
        vec2 uv=vReflection.xy/vReflection.w;
        uv+=vec2(waves*(.001+uWind*.002),waves*.00065)+disturbance;
        vec3 reflected=texture2D(tDiffuse,uv).rgb;
        reflected=(reflected+texture2D(tDiffuse,uv+vec2(.0012,0)).rgb+texture2D(tDiffuse,uv-vec2(.0012,0)).rgb)/3.0;
        float grain=wash(p*vec2(5.0,22.0));
        float marks=smoothstep(.56,.74,noise(p*vec2(1.3,16.0)+vec2(0,uTime*.018)));
        float grazing=1.0-max(0.0,normalize(cameraPosition-vWorld).y);
        vec3 c=mix(color,reflected,.25+grazing*.37);
        c*=.79+grain*.27;
        c+=vec3(.12,.12,.093)*(marks*.32+crest*2.0);
        c*=.97+hash(floor(gl_FragCoord.xy))*.06;
        gl_FragColor=vec4(c,1);
        #include <colorspace_fragment>
      }`,
  };
}
