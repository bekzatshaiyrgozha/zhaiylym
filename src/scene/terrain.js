import * as THREE from 'three'
import meta from '../data/meta.json' with { type: 'json' }

// One scene unit is 100 m. Heights are stretched so the relief is readable from far away.
export const UNIT = 100
export const STRETCH = 1.6
export const SEA = 2300
export const [WIDTH, DEPTH] = meta.size
const [COLS, ROWS] = meta.grid
const STEP = WIDTH / (COLS - 1)

export const toY = (ele) => ((ele - SEA) / UNIT) * STRETCH

export async function loadHeights() {
  const response = await fetch('./data/terrain.bin')
  if (!response.ok) throw new Error('terrain')
  const raw = new Uint16Array(await response.arrayBuffer())
  const at = (c, r) => raw[Math.min(ROWS - 1, Math.max(0, r)) * COLS + Math.min(COLS - 1, Math.max(0, c))] / meta.scale + meta.base
  /** Elevation in metres at a local point (metres from the centre, x east, z south). */
  const elevation = (x, z) => {
    const c = (x + WIDTH / 2) / STEP
    const r = (z + DEPTH / 2) / STEP
    const c0 = Math.floor(c)
    const r0 = Math.floor(r)
    const u = c - c0
    const v = r - r0
    return (at(c0, r0) * (1 - u) + at(c0 + 1, r0) * u) * (1 - v) + (at(c0, r0 + 1) * (1 - u) + at(c0 + 1, r0 + 1) * u) * v
  }
  return { raw, elevation, y: (x, z) => toY(elevation(x * UNIT, z * UNIT)) }
}

const texture = (loader, url, set = {}) =>
  new Promise((resolve, reject) =>
    loader.load(url, (t) => resolve(Object.assign(t, { flipY: false, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }, set)), undefined, reject),
  )

const NOISE = /* glsl */ `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<3;i++){ s += a*vnoise(p); p = p*2.03 + 17.1; a *= .5; } return s; }
`

export async function createTerrain(heights, { coarse, year, anisotropy }) {
  const loader = new THREE.TextureLoader()
  const nearest = { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, generateMipmaps: false, colorSpace: THREE.NoColorSpace }
  const plain = { generateMipmaps: false, minFilter: THREE.LinearFilter, colorSpace: THREE.NoColorSpace }
  const ndvi = (y) => texture(loader, `./data/ndvi-${y}.webp`, plain)
  const [satellite, normal, zones, edge, first] = await Promise.all([
    texture(loader, './data/satellite.webp', { colorSpace: THREE.SRGBColorSpace, anisotropy }),
    texture(loader, './data/normal.webp', { colorSpace: THREE.NoColorSpace, anisotropy }),
    texture(loader, './data/zones.png', nearest),
    texture(loader, './data/edge.png', plain),
    ndvi(year),
  ])

  const skip = coarse ? 2 : 1
  const cols = (COLS - 1) / skip + 1
  const rows = (ROWS - 1) / skip + 1
  const position = new Float32Array(cols * rows * 3)
  const uv = new Float32Array(cols * rows * 2)
  for (let r = 0, i = 0; r < rows; r++)
    for (let c = 0; c < cols; c++, i++) {
      position[i * 3] = (c * skip * STEP - WIDTH / 2) / UNIT
      position[i * 3 + 1] = toY(heights.raw[r * skip * COLS + c * skip] / meta.scale + meta.base)
      position[i * 3 + 2] = (r * skip * STEP - DEPTH / 2) / UNIT
      uv[i * 2] = c / (cols - 1)
      uv[i * 2 + 1] = r / (rows - 1)
    }
  const index = new Uint32Array((cols - 1) * (rows - 1) * 6)
  for (let r = 0, i = 0; r < rows - 1; r++)
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c
      index.set([a, a + cols, a + 1, a + 1, a + cols, a + cols + 1], i)
      i += 6
    }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geometry.setIndex(new THREE.BufferAttribute(index, 1))
  geometry.computeVertexNormals()

  const lutData = new Uint8Array(32 * 4)
  const lut = new THREE.DataTexture(lutData, 32, 1)
  lut.needsUpdate = true
  const uniforms = {
    uNormalMap: { value: normal }, uZones: { value: zones }, uEdge: { value: edge }, uNdviA: { value: first }, uNdviB: { value: first }, uLut: { value: lut },
    uBlend: { value: 1 }, uVeg: { value: 0 }, uFill: { value: 0 }, uLines: { value: 0 }, uSelected: { value: 0 }, uHover: { value: 0 }, uActive: { value: 0 }, uTime: { value: 0 },
  }
  const material = new THREE.MeshLambertMaterial({ map: satellite })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPos;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPos = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vPos;
uniform sampler2D uNormalMap, uZones, uEdge, uNdviA, uNdviB, uLut;
uniform float uBlend, uVeg, uFill, uLines, uSelected, uHover, uActive, uTime;
${NOISE}
vec3 ramp(float v){
  vec3 a = vec3(.56,.40,.24), b = vec3(.90,.80,.52), c = vec3(.60,.72,.30), d = vec3(.16,.48,.19), e = vec3(.02,.24,.12);
  v = clamp((v - .12) / .74, 0., 1.);
  return v < .3 ? mix(a, b, v/.3) : v < .55 ? mix(b, c, (v-.3)/.25) : v < .8 ? mix(c, d, (v-.55)/.25) : mix(d, e, (v-.8)/.2);
}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
  float dist = length(vViewPosition);
  float near = 1. - smoothstep(14., 70., dist);
  float grain = .5;
  if (near > .01) grain = fbm(vPos.xz * 9.) * .62 + vnoise(vPos.xz * 60.) * .38;
  diffuseColor.rgb *= 1.12 + (grain - .5) * .55 * near;
  float ndvi = mix(texture2D(uNdviA, vMapUv).r, texture2D(uNdviB, vMapUv).r, uBlend);
  vec3 veg = pow(ramp(ndvi), vec3(1.7));
  diffuseColor.rgb = mix(diffuseColor.rgb, veg * (.82 + .36 * grain * near + .1), uVeg);
  float id = floor(texture2D(uZones, vMapUv).r * 255. + .5);
  float s = (texture2D(uEdge, vMapUv).r * 255. - 64.) * 4.;
  float known = step(.5, id);
  float inside = known * step(0., s);
  float d = max(0., abs(s) - 10. * step(0., s));
  vec4 info = texture2D(uLut, vec2((id + .5) / 32., .5));
  vec3 level = pow(info.rgb, vec3(2.2));
  float soft = smoothstep(0., 24., d) * inside;
  float gray = dot(diffuseColor.rgb, vec3(.3,.59,.11));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(gray) * vec3(1.02,1.,.96), uFill * .55);
  diffuseColor.rgb = mix(diffuseColor.rgb, level * (.5 + gray * 2.6), soft * uFill * .62);
  float sel = known * (1. - step(.5, abs(id - uSelected)));
  float hov = known * (1. - step(.5, abs(id - uHover)));
  float act = known * (1. - step(.5, abs(id - uActive)));
  diffuseColor.rgb *= 1. + .22 * hov * inside * (1. - sel);
  float w = max(5., fwidth(s) * 1.1);
  float line = known * (1. - smoothstep(w * .6, w * 1.5, d));
  vec3 lineColor = mix(vec3(.93,.90,.80), vec3(1.,.72,.18), max(sel, act));
  diffuseColor.rgb = mix(diffuseColor.rgb, lineColor, line * uLines * mix(mix(.75, .45, near), 1., max(sel, act)));
  float glow = exp(-d / 90.) * inside;
  diffuseColor.rgb += vec3(1.,.66,.16) * glow * (sel * .5 + act * (.35 + .18 * sin(uTime * 2.4)));
  float ele = vPos.y * ${(UNIT / STRETCH).toFixed(1)} + ${SEA}.;
  float e = ele / 100.;
  float contour = 1. - smoothstep(.0, 1.4, abs(fract(e - .5) - .5) / max(fwidth(e), 1e-4));
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .55, contour * max(uVeg, uFill) * .5 * (1. - smoothstep(120., 320., dist)));
  float cloud = smoothstep(.52, .72, fbm(vPos.xz * .018 + vec2(uTime * .012, uTime * .006)));
  diffuseColor.rgb *= 1. - .3 * cloud;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  vec3 nt = texture2D(uNormalMap, vMapUv).xyz * 2. - 1.;
  normal = normalize((viewMatrix * vec4(normalize(vec3(nt.x * ${STRETCH.toFixed(2)}, nt.z, nt.y * ${STRETCH.toFixed(2)})), 0.)).xyz);`)
  }
  const mesh = new THREE.Mesh(geometry, material)

  // Earth under the map, so the edge looks like a cut block and not like paper.
  const bottom = toY(meta.elevation[0]) - 14
  const ring = []
  for (let c = 0; c < cols; c++) ring.push(c)
  for (let r = 1; r < rows; r++) ring.push(r * cols + cols - 1)
  for (let c = cols - 2; c >= 0; c--) ring.push((rows - 1) * cols + c)
  for (let r = rows - 2; r >= 0; r--) ring.push(r * cols)
  const wall = []
  const shade = []
  for (let i = 0; i < ring.length - 1; i++) {
    const p = (k) => [position[ring[k] * 3], position[ring[k] * 3 + 1], position[ring[k] * 3 + 2]]
    const [a, b] = [p(i), p(i + 1)]
    wall.push(...a, a[0], bottom, a[2], ...b, ...b, a[0], bottom, a[2], b[0], bottom, b[2])
    for (const up of [1, 0, 1, 1, 0, 0]) shade.push(...(up ? [0.25, 0.19, 0.12] : [0.05, 0.045, 0.04]))
  }
  const wallGeometry = new THREE.BufferGeometry()
  wallGeometry.setAttribute('position', new THREE.Float32BufferAttribute(wall, 3))
  wallGeometry.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3))
  const skirt = new THREE.Mesh(wallGeometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }))

  // Zone numbers for picking.
  const canvas = document.createElement('canvas')
  canvas.width = zones.image.width
  canvas.height = zones.image.height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  context.drawImage(zones.image, 0, 0)
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
  const zoneAt = (x, z) => {
    const c = Math.floor(((x * UNIT + WIDTH / 2) / WIDTH) * canvas.width)
    const r = Math.floor(((z * UNIT + DEPTH / 2) / DEPTH) * canvas.height)
    return c < 0 || r < 0 || c >= canvas.width || r >= canvas.height ? 0 : pixels[(r * canvas.width + c) * 4]
  }

  const cache = { [year]: first }
  const setYear = async (y) => {
    const next = (cache[y] ??= await ndvi(y))
    if (uniforms.uNdviB.value === next) return
    uniforms.uNdviA.value = uniforms.uNdviB.value
    uniforms.uNdviB.value = next
    uniforms.uBlend.value = 0
  }
  const setColours = (colours) => {
    colours.forEach((hex, i) => {
      const c = parseInt(hex.slice(1), 16)
      lutData.set([c >> 16, (c >> 8) & 255, c & 255, 255], (i + 1) * 4)
    })
    lut.needsUpdate = true
  }
  return { group: new THREE.Group().add(mesh, skirt), uniforms, zoneAt, setYear, setColours }
}
