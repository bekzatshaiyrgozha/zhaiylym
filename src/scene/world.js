import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import places from '../data/places.json' with { type: 'json' }
import { ZONES } from '../conditions.js'
import { track } from '../track.js'
import { createTerrain, DEPTH, loadHeights, toY, UNIT, WIDTH } from './terrain.js'
import { animals, house, observatory, ribbon, spruce, yurt } from './models.js'

const HORIZON = new THREE.Color('#bdd3e0')
const SUN = new THREE.Vector3(0.62, 0.62, 0.48).normalize()
const s = (p) => [p[0] / UNIT, p[1] / UNIT]
const ease = (t) => t * t * (3 - 2 * t)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

function sky() {
  return new THREE.Mesh(
    new THREE.SphereGeometry(900, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: SUN }, horizon: { value: HORIZON } },
      vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 v; uniform vec3 sun, horizon;
        void main(){ float h = max(v.y, 0.); vec3 top = vec3(.05,.18,.46);
          vec3 c = mix(horizon, vec3(.16,.42,.74), smoothstep(-.01, .26, h)); c = mix(c, top, smoothstep(.15, .8, h));
          float d = max(dot(normalize(v), sun), 0.); c += vec3(1.,.85,.6) * (pow(d, 350.) * 1.4 + pow(d, 12.) * .16);
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`,
    }),
  )
}

function cloudTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4
    const r = 6 + ((i * 37) % 26)
    const [x, y, size] = [64 + Math.cos(a) * r * 1.1, 66 + Math.sin(a) * r * 0.55, 14 + ((i * 13) % 17)]
    const grad = g.createRadialGradient(x, y, 0, x, y, size)
    grad.addColorStop(0, 'rgba(255,255,255,.2)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 128, 128)
  }
  return new THREE.CanvasTexture(c)
}

export async function createWorld(canvas, { year, small, calm, onPick, onHover, onFrame, onTouch }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.22
  let ratio = Math.min(devicePixelRatio, 1.5)
  renderer.setPixelRatio(ratio)

  const heights = await loadHeights()
  const { y } = heights
  const terrain = await createTerrain(heights, { coarse: small, year, anisotropy: renderer.capabilities.getMaxAnisotropy() })
  const scene = new THREE.Scene()
  scene.background = HORIZON
  scene.fog = new THREE.FogExp2(HORIZON, 0.0026)
  const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 2000)
  const dome = sky()
  scene.add(dome, terrain.group)
  const sun = new THREE.DirectionalLight('#fff0d6', 2.5)
  sun.position.copy(SUN)
  scene.add(sun, new THREE.HemisphereLight('#cfe3f5', '#5d5238', 1.5))

  // Rivers and tracks from OpenStreetMap.
  const time = { value: 0 }
  const water = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 } }]),
    vertexShader: `attribute vec2 along; varying vec2 vA;
#include <fog_pars_vertex>
      void main(){ vA = along; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
      }`,
    fragmentShader: `varying vec2 vA; uniform float uTime;
#include <fog_pars_fragment>
      void main(){ float ripple = .5 + .5 * sin(vA.x * 5. - uTime * 2.6 + sin(vA.y * 4. + vA.x) * 1.2);
        gl_FragColor = vec4(mix(vec3(.13,.40,.58), vec3(.62,.86,.96), ripple * .38), .92 * (1. - smoothstep(.55, 1., abs(vA.y))));
        #include <fog_fragment>
      }`,
  })
  water.uniforms.uTime = time
  const streams = places.water.map((w) => ribbon(w.path.map(s), w.name?.en === 'Assy' ? 0.26 : w.river ? 0.2 : 0.12, y, 0.07))
  scene.add(new THREE.Mesh(mergeGeometries(streams), water))
  const dust = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, color: '#e8dcc0', transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })
  scene.add(new THREE.Mesh(mergeGeometries(places.tracks.map((t) => ribbon(t.map(s), 0.07, y, 0.06))), dust))

  // Spruce forest: positions come from the satellite image, the shape of a tree is an illustration.
  const solid = new THREE.MeshLambertMaterial({ vertexColors: true })
  const raw = new Int16Array(await (await fetch('./data/trees.bin')).arrayBuffer())
  const total = Math.floor(raw.length / 2 / (small ? 3 : 1.4))
  const forest = new THREE.InstancedMesh(spruce(), solid, total)
  const m = new THREE.Object3D()
  for (let i = 0; i < total; i++) {
    const [x, z] = [raw[i * 2] / UNIT, raw[i * 2 + 1] / UNIT]
    const size = 0.62 + ((i * 7919) % 100) / 190
    m.position.set(x, y(x, z) - 0.05, z)
    m.rotation.y = i
    m.scale.set(size * 0.9, size * 1.15, size * 0.9)
    m.updateMatrix()
    forest.setMatrixAt(i, m.matrix)
    forest.setColorAt(i, new THREE.Color().setHSL(0.3 + ((i * 31) % 10) / 220, 0.12, 0.72 + ((i * 17) % 10) / 36))
  }
  forest.frustumCulled = false
  scene.add(forest)

  const put = (geometry, [x, z], size, turn = 0) => {
    const mesh = new THREE.Mesh(geometry, solid)
    mesh.position.set(x, y(x, z) - 0.03, z)
    mesh.scale.setScalar(size)
    mesh.rotation.y = turn
    scene.add(mesh)
    return mesh
  }
  const home = house()
  places.buildings.forEach((b, i) => put(home, s(b), 0.95, i))
  const camp = s(places.camp)
  const tent = yurt()
  ;[[0, 0, 1.5], [1.9, 0.9, 1.15], [-1.6, 1.3, 1.1]].forEach(([dx, dz, size]) => put(tent, [camp[0] + dx, camp[1] + dz], size, 0.3))
  for (const p of places.spots.filter((p) => p.id === 'observatory')) put(observatory(), s(p.at), 1.9, 0.6)

  // Clouds around the block hide its cut edges.
  const puff = cloudTexture()
  const clouds = new THREE.Group()
  const rim = small ? 34 : 56
  for (let i = 0; i < rim + 14; i++) {
    const cloud = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: i < rim ? 0.85 : 0.5, color: '#f4f7f7', fog: true }))
    if (i < rim) {
      const a = (i / rim) * Math.PI * 2
      const k = 1 / Math.max(Math.abs(Math.cos(a)) / (WIDTH / 2 / UNIT + 16), Math.abs(Math.sin(a)) / (DEPTH / 2 / UNIT + 16))
      const x = Math.cos(a) * k
      const z = Math.sin(a) * k
      cloud.position.set(x, -9 + ((i * 7) % 6), z)
      cloud.scale.set(76 + ((i * 13) % 34), 34 + ((i * 5) % 12), 1)
    } else {
      const j = i - rim
      cloud.position.set(-125 + ((j * 61) % 250), 46 + ((j * 7) % 9), j % 2 ? -88 + (j % 5) * 6 : 80 - (j % 5) * 6)
      cloud.scale.set(38 + ((j * 13) % 26), 15 + ((j * 5) % 7), 1)
    }
    cloud.userData.x = cloud.position.x
    clouds.add(cloud)
  }
  scene.add(clouds)

  // Herd.
  const herdGroup = new THREE.Group()
  scene.add(herdGroup)
  const MAX = { sheep: 60, cattle: 26, horses: 16, camels: 12 }
  const LENGTH = { sheep: 0.34, cattle: 0.56, horses: 0.6, camels: 0.66 }
  const packs = {}
  for (const kind of Object.keys(MAX)) {
    const mesh = new THREE.InstancedMesh(animals[kind](), solid, MAX[kind])
    mesh.frustumCulled = false
    mesh.count = 0
    const seed = Array.from({ length: MAX[kind] }, (_, i) => {
      const a = i * 2.39996 + kind.length
      const r = Math.sqrt((i + 0.5) / MAX[kind]) * (kind === 'sheep' ? 2.6 : 3.6)
      return { x: Math.cos(a) * r, z: Math.sin(a) * r * 0.8, p: i * 1.7, turn: 0 }
    })
    packs[kind] = { mesh, seed }
    herdGroup.add(mesh)
  }
  const route = new THREE.Group()
  scene.add(route)
  const routeMaterial = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12, uniforms: { uDay: { value: 0 }, uTime: time },
    vertexShader: 'attribute vec2 along; attribute float day; varying vec2 vA; varying float vDay; void main(){ vA = along; vDay = day; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vA; varying float vDay; uniform float uDay, uTime;
      void main(){ float dash = step(.42, fract(vA.x * .55 - uTime * .35)); float done = step(vDay, uDay);
        float a = dash * mix(.32, .95, done); if (a < .02) discard; gl_FragColor = vec4(mix(vec3(1.,.95,.8), vec3(1.,.76,.25), done), a);
#include <colorspace_fragment>
      }`,
  })

  // Wall of light around the selected zone.
  const curtain = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float up; varying float v; void main(){ v = up; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying float v; void main(){ gl_FragColor = vec4(1., .74, .26, pow(1. - v, 2.2) * .5); }',
    }),
  )
  curtain.frustumCulled = false
  scene.add(curtain)

  // Camera.
  const controls = new OrbitControls(camera, canvas)
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.07, minDistance: 7, maxDistance: 290, maxPolarAngle: 1.47, zoomToCursor: true, rotateSpeed: 0.6, panSpeed: 0.8 })
  const wide = () => camera.aspect > 1.1
  const views = {
    home: () => (wide() ? { p: [-74, 104, 150], t: [2, -4, 2] } : { p: [-40, 150, 215], t: [4, -2, 4] }),
    start: () => ({ p: [-135, 26, 46], t: [-60, 4, 4] }),
  }
  let move = null
  const fly = (to, seconds = 2) => {
    const a = { p: camera.position.clone(), t: controls.target.clone() }
    move = { a, b: { p: new THREE.Vector3(...to.p), t: new THREE.Vector3(...to.t) }, at: 0, seconds: calm ? 0.01 : seconds }
  }
  const focus = (x, z, distance, seconds) => {
    const angle = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z)
    const ground = y(x, z)
    fly({ p: [x + Math.sin(angle) * distance, ground + distance * 0.62, z + Math.cos(angle) * distance], t: [x, ground, z] }, seconds)
  }
  // Flight along the Assy river.
  const assy = places.water.filter((w) => w.name?.en === 'Assy').flatMap((w) => w.path.map(s)).sort((a, b) => a[0] - b[0])
  const path = []
  for (let x = -118; x <= 118; x += 14) {
    const close = assy.filter((p) => Math.abs(p[0] - x) < 12)
    if (close.length) path.push(new THREE.Vector3(x, 0, close.reduce((v, p) => v + p[1], 0) / close.length))
  }
  for (const p of path) p.y = y(p.x, p.z) + 9
  const flight = new THREE.CatmullRomCurve3(path)
  let tour = null

  // Labels are plain HTML, so they stay sharp and can be read by a screen reader.
  let labels = []
  const size = { w: 1, h: 1 }
  const resize = () => {
    size.w = canvas.parentElement.clientWidth
    size.h = canvas.parentElement.clientHeight
    renderer.setSize(size.w, size.h, false)
    camera.aspect = size.w / Math.max(1, size.h)
    camera.fov = camera.aspect < 1 ? 50 : 42
    // The left panel covers part of the map, so the middle of the view moves to the right.
    if (size.w > 820) camera.setViewOffset(size.w, size.h, -186, 22, size.w, size.h)
    else camera.setViewOffset(size.w, size.h, 0, size.h * 0.03, size.w, size.h)
    camera.updateProjectionMatrix()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas.parentElement)
  resize()

  const eye = new THREE.Vector3()
  const hidden = (p) => {
    eye.copy(camera.position).sub(p)
    const far = eye.length()
    eye.normalize()
    for (let d = 1.6; d < Math.min(far, 90); d += 1 + d * 0.06) {
      const x = p.x + eye.x * d
      const z = p.z + eye.z * d
      if (p.y + eye.y * d > 22) return false
      if (p.y + eye.y * d < y(x, z) - 0.5) return true
    }
    return false
  }
  const v = new THREE.Vector3()
  const layout = () => {
    const taken = []
    for (const l of labels) {
      const w = l.world
      v.copy(w).project(camera)
      let show = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05
      const distance = camera.position.distanceTo(w)
      if (show && l.max && distance > l.max) show = false
      const [x, z] = [(v.x * 0.5 + 0.5) * size.w, (-v.y * 0.5 + 0.5) * size.h]
      if (show && !l.always) {
        const box = [x - l.w / 2, z - l.h, x + l.w / 2, z]
        show = !taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1]) && !hidden(w)
        if (show) taken.push(box)
      } else if (show) taken.push([x - l.w / 2, z - l.h, x + l.w / 2, z])
      if (show !== l.shown) {
        l.shown = show
        l.el.classList.toggle('on', show)
      }
      if (show) l.el.style.transform = `translate(${x.toFixed(1)}px,${z.toFixed(1)}px)`
    }
  }

  // Picking by walking along the view ray until it meets the ground.
  const ray = new THREE.Raycaster()
  const ground = (event) => {
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(new THREE.Vector2(((event.clientX - r.left) / r.width) * 2 - 1, -((event.clientY - r.top) / r.height) * 2 + 1), camera)
    const { origin: o, direction: d } = ray.ray
    let last = 0
    for (let t = 1; t < 700; t += 0.5 + t * 0.006) {
      const [x, z] = [o.x + d.x * t, o.z + d.z * t]
      if (Math.abs(x) < WIDTH / 2 / UNIT && Math.abs(z) < DEPTH / 2 / UNIT && o.y + d.y * t < y(x, z)) {
        let [a, b] = [last, t]
        for (let i = 0; i < 8; i++) {
          const k = (a + b) / 2
          if (o.y + d.y * k < y(o.x + d.x * k, o.z + d.z * k)) b = k
          else a = k
        }
        return [o.x + d.x * b, o.z + d.z * b]
      }
      last = t
    }
    return null
  }
  let down = null
  let hovered = 0
  const pick = (e) => {
    const p = ground(e)
    return p ? terrain.zoneAt(...p) : 0
  }
  const stop = () => {
    move = null
    if (tour) {
      tour = null
      controls.enabled = true
      onTouch?.()
    }
  }
  const on = {
    pointerdown: (e) => {
      down = [e.clientX, e.clientY]
      stop()
      state.follow = false
    },
    pointerup: (e) => {
      if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) onPick(ZONES[pick(e) - 1]?.code ?? null)
      down = null
    },
    pointermove: (e) => {
      if (down || e.pointerType === 'touch' || tour) return
      const id = pick(e)
      if (id === hovered) return
      hovered = id
      terrain.uniforms.uHover.value = id
      canvas.style.cursor = id ? 'pointer' : 'grab'
      onHover?.(ZONES[id - 1]?.code ?? null)
    },
    wheel: () => {
      stop()
      state.follow = false
    },
  }
  for (const [k, f] of Object.entries(on)) canvas.addEventListener(k, f, { passive: true })

  const state = { day: 0, herd: {}, path: null, follow: false, veg: 0, fill: 0, lines: 0, scale: 1 }
  const herdAt = new THREE.Vector3(camp[0], y(...camp), camp[1])
  let heading = 0
  const placeHerd = (dt, now) => {
    const at = track(state.path, state.day, places.camp)
    const [x, z] = s(at.at)
    const dx = x - herdAt.x
    const dz = z - herdAt.z
    if (Math.hypot(dx, dz) > 0.0005) heading = Math.atan2(-dz, dx)
    herdAt.set(x, y(x, z), z)
    state.scale = clamp(camera.position.distanceTo(herdAt) / 42, 0.75, 3)
    for (const [kind, pack] of Object.entries(packs)) {
      const n = Number(state.herd[kind]) || 0
      pack.mesh.count = n ? clamp(Math.round(Math.sqrt(n) * 1.35), 2, MAX[kind]) : 0
      for (let i = 0; i < pack.mesh.count; i++) {
        const a = pack.seed[i]
        const px = x + (a.x + Math.sin(now * 0.22 + a.p) * 0.4) * state.scale
        const pz = z + (a.z + Math.cos(now * 0.19 + a.p * 1.3) * 0.4) * state.scale
        const aim = at.moving ? heading + Math.sin(a.p) * 0.25 : a.p * 2 + Math.sin(now * 0.15 + a.p) * 0.9
        a.turn += Math.atan2(Math.sin(aim - a.turn), Math.cos(aim - a.turn)) * Math.min(1, dt * 3)
        m.position.set(px, y(px, pz) + Math.abs(Math.sin(now * (at.moving ? 9 : 2) + a.p)) * (at.moving ? 0.03 : 0.006) * state.scale, pz)
        m.rotation.set(0, a.turn, 0)
        m.scale.setScalar(LENGTH[kind] * state.scale * (0.9 + (i % 5) * 0.05))
        m.updateMatrix()
        pack.mesh.setMatrixAt(i, m.matrix)
      }
      pack.mesh.instanceMatrix.needsUpdate = true
    }
    terrain.uniforms.uActive.value = at.step && state.day > 0 ? ZONES.findIndex((q) => q.code === at.step.id) + 1 : 0
    routeMaterial.uniforms.uDay.value = state.day
    return at
  }

  let last = performance.now()
  let slow = 0
  let frames = 0
  const herdLabel = { world: herdAt }
  const tick = () => {
    const t = performance.now()
    const dt = Math.min(0.1, (t - last) / 1000)
    last = t
    const now = t / 1000
    time.value = now % 1000
    const u = terrain.uniforms
    u.uTime.value = time.value
    const go = (key, to, speed = 4) => (u[key].value += (to - u[key].value) * Math.min(1, dt * speed))
    go('uVeg', state.veg)
    go('uFill', state.fill)
    go('uLines', state.lines)
    u.uBlend.value = Math.min(1, u.uBlend.value + dt / 0.7)
    onFrame?.(dt)
    placeHerd(dt, now)
    if (tour) {
      tour.at += dt / tour.seconds
      if (tour.at >= 1) {
        tour = null
        controls.enabled = true
        fly(views.home(), 4)
        onTouch?.()
      } else {
        const k = tour.at
        const p = flight.getPointAt(k)
        const q = flight.getPointAt(Math.min(1, k + 0.12))
        const side = Math.sin(k * Math.PI * 2) * 5
        p.z += side
        p.y = Math.max(p.y + Math.sin(k * Math.PI) * 3, y(p.x, p.z) + 4.5)
        const blend = Math.min(1, dt * 2.6)
        camera.position.lerp(p, tour.first ? 1 : blend)
        controls.target.lerp(q.setY(q.y - 6 + k * 2), tour.first ? 1 : blend)
        tour.first = false
        camera.lookAt(controls.target)
      }
    } else if (move) {
      move.at = Math.min(1, move.at + dt / move.seconds)
      const k = ease(move.at)
      camera.position.lerpVectors(move.a.p, move.b.p, k)
      controls.target.lerpVectors(move.a.t, move.b.t, k)
      if (move.at >= 1) move = null
      controls.update()
    } else {
      if (state.follow) {
        v.copy(herdAt).sub(controls.target).multiplyScalar(Math.min(1, dt * 1.8))
        controls.target.add(v)
        camera.position.add(v)
      }
      controls.target.x = clamp(controls.target.x, -125, 125)
      controls.target.z = clamp(controls.target.z, -95, 95)
      controls.update()
    }
    const floor = Math.abs(camera.position.x) < WIDTH / 2 / UNIT && Math.abs(camera.position.z) < DEPTH / 2 / UNIT ? y(camera.position.x, camera.position.z) + 1.6 : -4
    if (camera.position.y < floor) camera.position.y = floor
    dome.position.copy(camera.position)
    scene.fog.density = 0.0036 - 0.0024 * clamp((camera.position.y - 10) / 90, 0, 1)
    for (const c of clouds.children) c.position.x = c.userData.x + Math.sin(now * 0.02 + c.userData.x) * 4
    herdLabel.world = herdAt
    renderer.render(scene, camera)
    if (frames++ % 2 === 0) layout()
    // Lower the resolution when the device cannot keep up.
    slow = dt > 0.034 ? slow + 1 : Math.max(0, slow - 0.5)
    if (slow > 40 && ratio > 0.8) {
      ratio = Math.max(0.8, ratio - 0.3)
      renderer.setPixelRatio(ratio)
      resize()
      slow = 0
    }
  }

  const ringOf = (zone) => zone.ring.map(s)
  const api = {
    camp, herdAt, heights, renderer, scene, camera, uniforms: terrain.uniforms,
    start() {
      const first = views.start()
      const home_ = views.home()
      camera.position.set(...(calm ? home_.p : first.p))
      controls.target.set(...(calm ? home_.t : first.t))
      controls.update()
      renderer.setAnimationLoop(tick)
      if (!calm) fly(home_, 5.5)
    },
    home: () => fly(views.home(), 1.8),
    top: () => fly({ p: [4, 235, 3], t: [4, 0, 0] }, 1.8),
    tour(seconds = 34) {
      stop()
      state.follow = false
      controls.enabled = false
      tour = { at: 0, seconds, first: calm }
    },
    endTour: stop,
    setLabels(list) {
      labels = list.map((l) => {
        const [x, z] = s(l.at ?? [0, 0])
        return { ...l, world: l.herd ? herdAt : new THREE.Vector3(x, (l.ele ? toY(l.ele) : y(x, z)) + (l.lift ?? 0.6), z), w: l.el.offsetWidth + 6, h: l.el.offsetHeight + 4, shown: undefined }
      })
    },
    setLayer(layer) {
      state.veg = layer === 'vegetation' ? 1 : 0
      state.fill = layer === 'condition' ? 1 : 0
    },
    setLines: (show) => (state.lines = show ? 1 : 0),
    setYear: terrain.setYear,
    setColours: terrain.setColours,
    setHerd: (herd) => (state.herd = herd),
    setDay: (day) => (state.day = day),
    setPath(plan) {
      state.path = plan
      for (const c of [...route.children]) {
        c.geometry.dispose()
        route.remove(c)
      }
      if (!plan) return
      let here = places.camp
      for (const step of plan.steps) {
        const to = ZONES.find((q) => q.code === step.id).at
        const g = ribbon([s(here), s(to)], 0.13, y, 0.16)
        g.setAttribute('day', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(step.from - 1), 1))
        route.add(new THREE.Mesh(g, routeMaterial))
        here = to
      }
    },
    showRoute: (show) => (route.visible = show),
    select(code, move_ = true) {
      const i = ZONES.findIndex((q) => q.code === code)
      terrain.uniforms.uSelected.value = i + 1
      curtain.visible = i >= 0
      if (i < 0) return
      const ring = ringOf(ZONES[i])
      const position = []
      const up = []
      for (let k = 0; k < ring.length - 1; k++) {
        const n = Math.max(1, Math.ceil(Math.hypot(ring[k + 1][0] - ring[k][0], ring[k + 1][1] - ring[k][1]) / 0.5))
        for (let j = 0; j < n; j++) {
          const p = (f) => [ring[k][0] + (ring[k + 1][0] - ring[k][0]) * f, ring[k][1] + (ring[k + 1][1] - ring[k][1]) * f]
          const [a, b] = [p(j / n), p((j + 1) / n)]
          const [ya, yb] = [y(...a), y(...b)]
          position.push(a[0], ya, a[1], b[0], yb, b[1], a[0], ya + 1.7, a[1], a[0], ya + 1.7, a[1], b[0], yb, b[1], b[0], yb + 1.7, b[1])
          up.push(0, 0, 1, 1, 0, 1)
        }
      }
      curtain.geometry.dispose()
      curtain.geometry = new THREE.BufferGeometry()
      curtain.geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
      curtain.geometry.setAttribute('up', new THREE.Float32BufferAttribute(up, 1))
      if (move_) focus(...s(ZONES[i].at), wide() ? 62 : 92, 1.6)
    },
    follow(on_) {
      state.follow = on_
      if (on_) focus(herdAt.x, herdAt.z, wide() ? 34 : 46, 1.4)
    },
    /** For screenshots in the documentation. */
    view(p, t) {
      move = null
      camera.position.set(...p)
      controls.target.set(...t)
      controls.update()
    },
    dispose() {
      renderer.setAnimationLoop(null)
      observer.disconnect()
      for (const [k, f] of Object.entries(on)) canvas.removeEventListener(k, f)
      controls.dispose()
      renderer.dispose()
    },
  }
  return api
}
