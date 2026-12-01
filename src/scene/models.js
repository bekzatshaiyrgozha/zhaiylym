import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const part = (geometry, colour, x, y, z, sx = 1, sy = 1, sz = 1, turn = [0, 0, 0]) => {
  const g = (geometry.index ? geometry.toNonIndexed() : geometry).clone()
  g.scale(sx, sy, sz).rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]).translate(x, y, z)
  const c = new THREE.Color(colour)
  const n = g.attributes.position.count
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3))
  g.deleteAttribute('uv')
  return g
}
const ball = new THREE.IcosahedronGeometry(1, 1)
const box = new THREE.BoxGeometry(1, 1, 1)
const legs = (colour, x, z, h, w = 0.07) => [[x, z], [x, -z], [-x, z], [-x, -z]].map(([a, b]) => part(box, colour, a, h / 2, b, w, h, w))

// Every animal looks along +x and stands on y = 0. Length is about one unit.
export const animals = {
  sheep: () => mergeGeometries([part(ball, '#efe8d8', 0, 0.5, 0, 0.46, 0.33, 0.32), part(ball, '#f7f1e4', -0.1, 0.6, 0, 0.3, 0.24, 0.26), part(ball, '#39302a', 0.5, 0.58, 0, 0.17, 0.15, 0.12), ...legs('#39302a', 0.22, 0.14, 0.3)]),
  cattle: () => mergeGeometries([part(box, '#7a4325', 0, 0.68, 0, 0.98, 0.44, 0.42), part(box, '#8a5030', 0.5, 0.82, 0, 0.3, 0.34, 0.3), part(box, '#e9dcc6', 0.74, 0.9, 0, 0.26, 0.24, 0.24), part(box, '#e9dcc6', 0.72, 1.04, 0, 0.05, 0.06, 0.46), part(box, '#e9dcc6', -0.1, 0.5, 0, 0.5, 0.12, 0.34), ...legs('#5e331c', 0.36, 0.14, 0.5, 0.11)]),
  horses: () => mergeGeometries([part(box, '#4a2d1b', 0, 0.82, 0, 0.94, 0.38, 0.34), part(box, '#4a2d1b', 0.52, 1.1, 0, 0.22, 0.62, 0.22, [0, 0, -0.5]), part(box, '#553520', 0.76, 1.34, 0, 0.38, 0.19, 0.17, [0, 0, -0.45]), part(box, '#17110d', 0.44, 1.26, 0, 0.12, 0.5, 0.08, [0, 0, -0.5]), part(box, '#17110d', -0.56, 0.74, 0, 0.1, 0.5, 0.09, [0, 0, -0.25]), ...legs('#2c1a10', 0.36, 0.12, 0.66, 0.09)]),
  camels: () => mergeGeometries([part(box, '#b68a55', 0, 0.98, 0, 1, 0.38, 0.38), part(ball, '#a67a46', -0.22, 1.24, 0, 0.17, 0.28, 0.16), part(ball, '#a67a46', 0.2, 1.24, 0, 0.17, 0.28, 0.16), part(box, '#b68a55', 0.66, 1.22, 0, 0.18, 0.66, 0.18, [0, 0, -0.35]), part(box, '#b68a55', 0.86, 1.5, 0, 0.34, 0.18, 0.16), ...legs('#95703f', 0.38, 0.13, 0.82, 0.1)]),
}

export function yurt() {
  const wall = part(new THREE.CylinderGeometry(0.5, 0.52, 0.4, 28, 1), '#f3ecdc', 0, 0.2, 0)
  const belt = part(new THREE.CylinderGeometry(0.518, 0.523, 0.07, 28, 1), '#a3342c', 0, 0.36, 0)
  const belt2 = part(new THREE.CylinderGeometry(0.522, 0.528, 0.045, 28, 1), '#c99a3c', 0, 0.09, 0)
  const roof = part(new THREE.CylinderGeometry(0.1, 0.56, 0.3, 28, 1), '#e9dfc9', 0, 0.55, 0)
  const crown = part(new THREE.CylinderGeometry(0.09, 0.11, 0.06, 16, 1), '#8a2f28', 0, 0.71, 0)
  const door = part(box, '#7d2c22', 0, 0.17, 0.51, 0.22, 0.32, 0.06)
  return mergeGeometries([wall, belt, belt2, roof, crown, door])
}

export function observatory() {
  return mergeGeometries([
    part(new THREE.CylinderGeometry(0.42, 0.45, 0.6, 24), '#e4e6e8', 0, 0.3, 0),
    part(new THREE.SphereGeometry(0.46, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#f6f8fa', 0, 0.6, 0),
    part(box, '#2d3a44', 0.2, 0.86, 0, 0.5, 0.36, 0.09),
    part(box, '#d7d9db', -0.75, 0.16, 0.2, 0.5, 0.32, 0.36),
  ])
}

export const house = () => mergeGeometries([part(box, '#e7e1d2', 0, 0.12, 0, 0.3, 0.24, 0.2), part(new THREE.CylinderGeometry(0.001, 0.2, 0.14, 4), '#93412f', 0, 0.31, 0, 1, 1, 0.8, [0, Math.PI / 4, 0])])

export const spruce = () => mergeGeometries([
  part(new THREE.ConeGeometry(0.33, 0.78, 6, 1, true), '#24452f', 0, 0.48, 0),
  part(new THREE.ConeGeometry(0.21, 0.7, 5, 1, true), '#305a3e', 0, 0.9, 0),
])

/** Flat strip that follows the ground. `points` are scene coordinates [x, z]. */
export function ribbon(points, width, y, lift, every = 0.4) {
  const path = []
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b] = [points[i], points[i + 1]]
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / every))
    for (let k = 0; k < n; k++) path.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n])
  }
  path.push(points.at(-1))
  const position = []
  const along = []
  const index = []
  let length = 0
  path.forEach((p, i) => {
    const a = path[Math.max(0, i - 1)]
    const b = path[Math.min(path.length - 1, i + 1)]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const nx = (-(b[1] - a[1]) / l) * width
    const nz = ((b[0] - a[0]) / l) * width
    if (i) length += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1])
    for (const s of [1, -1]) {
      const [x, z] = [p[0] + nx * s, p[1] + nz * s]
      position.push(x, Math.max(y(x, z), y(p[0], p[1])) + lift, z)
      along.push(length, s)
    }
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1)
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute('along', new THREE.Float32BufferAttribute(along, 2))
  g.setIndex(index)
  return g
}
