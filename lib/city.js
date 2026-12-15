import * as T from 'three'

// A static model, redrawn only when the camera or the visible tiles change.
function cityBlock(items) {
  const verts = [],
    rgb = [],
    indices = []
  const palette = ['#fcf9ec', '#fffdf5', '#fff5de', '#fbf6e8'].map(
    (c) => new T.Color(c),
  )
  const roofs = [
    '#e2e0d7',
    '#eae6d7',
    '#e4dfcf',
    '#dddcd3',
    '#f5f1df',
    '#d7d9ce',
    '#d4d6d1',
    '#e8e5da',
  ].map((c) => new T.Color(c))
  function vertex(x, h, z, c, k) {
    verts.push(x, h, z)
    rgb.push(c.r * k, c.g * k, c.b * k)
  }
  for (const b of items) {
    const n = (b.length - 1) / 2,
      x = b[1],
      z = b[2]
    const seed = Math.abs(((x * 277) ^ (z * 171)) * 31),
      h = Math.max(9, Math.min(b[0], 180)) * 1.15
    const points = []
    for (let i = 1; i < b.length; i += 2)
      points.push(new T.Vector2(b[i], b[i + 1]))
    const tris = T.ShapeUtils.triangulateShape(points, [])
    const base = verts.length / 3,
      cap = roofs[seed % roofs.length],
      wall = palette[seed % palette.length]
    for (const p of points) vertex(p.x, h, p.y, cap, 1)
    for (const [i, j, k] of tris) indices.push(base + i, base + j, base + k)
    const sign = T.ShapeUtils.isClockWise(points) ? 1 : -1
    for (let j = 0; j < points.length; j++) {
      const a = points[j],
        c = points[(j + 1) % points.length],
        len = a.distanceTo(c) || 1
      const light =
        0.76 + (0.23 * sign * ((a.y - c.y) * 0.82 + (c.x - a.x) * 0.56)) / len
      const i = verts.length / 3
      vertex(a.x, 0, a.y, wall, light * 0.69)
      vertex(c.x, 0, c.y, wall, light * 0.69)
      vertex(c.x, h, c.y, wall, light)
      vertex(a.x, h, a.y, wall, light)
      indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(indices)
  return new T.Mesh(
    g,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  )
}
function landmarks(scene) {
  const tower = new T.Group()
  // Coordinates in metres relative to 2.35 E, 48.86 N.
  tower.position.set(-4060, 1, 179)
  tower.scale.setScalar(3.05)
  scene.add(tower)
  const mats = {}
  function mesh(g, c, group = tower) {
    const m = new T.Mesh(
      g,
      (mats[c] ??= new T.MeshLambertMaterial({ color: c, flatShading: true })),
    )
    group.add(m)
    return m
  }
  function box(x, y, z, w, h, d, c, group) {
    const m = mesh(new T.BoxGeometry(w, h, d), c, group)
    m.position.set(x, y, z)
    return m
  }
  const iron = '#694731',
    gold = '#c88c4c',
    bronze = '#97603e'
  function rod(a, b, w, c = iron) {
    const v = b.clone().sub(a),
      m = mesh(new T.CylinderGeometry(w, w * 1.06, v.length(), 5), c)
    m.position.lerpVectors(a, b, 0.5)
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())
  }
  const layers = [
    [0, 61, 11],
    [57, 35, 8],
    [115, 18, 5],
    [178, 10, 3],
    [234, 6, 2],
    [276, 4, 1.6],
  ]
  const corners = [
    [-1, -1],
    [-1, 1],
    [1, 1],
    [1, -1],
  ]
  for (let i = 1; i < layers.length; i++) {
    const [h, w, r] = layers[i - 1],
      [H, W, R] = layers[i]
    const pt = (j, u) => {
      const [x, z] = corners[j % 4]
      let k = w + (W - w) * u
      return new T.Vector3(x * k, h + (H - h) * u, z * k)
    }
    for (let j = 0; j < 4; j++) {
      const a = pt(j, 0),
        b = pt(j, 1)
      const leg = mesh(new T.CylinderGeometry(R, r, a.distanceTo(b), 4), bronze)
      leg.position.lerpVectors(a, b, 0.5)
      leg.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        b.clone().sub(a).normalize(),
      )
      const count = i <= 2 ? 2 : 4
      for (let k = 0; k < count; k++) {
        if (i === 1 && k === 0) continue
        rod(pt(j, k / count), pt(j + 1, (k + 1) / count), i < 3 ? 1.7 : 1)
        rod(pt(j + 1, k / count), pt(j, (k + 1) / count), i < 3 ? 1.7 : 1, gold)
      }
      if (i === 1) {
        let prev = a
        for (let k = 1; k <= 12; k++) {
          const p = a.clone().lerp(pt(j + 1, 0), k / 12)
          p.y = 44 * Math.sqrt(1 - (k / 6 - 1) ** 2)
          rod(prev, p, 3)
          prev = p
        }
      }
    }
  }
  for (const [h, w] of [
    [57, 87],
    [115, 52],
    [276, 22],
  ]) {
    box(0, h, 0, w, 7, w, iron)
    box(0, h + 4, 0, w + 1, 2, w + 1, gold)
  }
  box(0, 285, 0, 12, 14, 12, bronze)
  box(0, 307, 0, 2.8, 39, 2.8, iron)
  const arc = new T.Group()
  scene.add(arc)
  arc.position.set(-4007, 0, -1529)
  arc.rotation.y = 0.46
  arc.scale.setScalar(2.1)
  for (let i of [-1, 1]) box(14 * i, 19, 0, 13, 38, 23, '#ffdfaf', arc)
  box(0, 41, 0, 45, 12, 25, '#ffe4bb', arc)
  box(0, 49, 0, 47, 4, 26, '#b89871', arc)
  const pyramid = mesh(new T.ConeGeometry(55, 49, 4), '#619b9c', scene)
  pyramid.position.set(-950, 26, -96)
  pyramid.rotation.y = 0.52
  for (let i of [-1, 1])
    box(45 + i * 22, 66, 800, 32, 130, 44, '#eac997', scene)
  box(123, 39, 814, 155, 78, 65, '#c7ab8d', scene)
  const light = new T.DirectionalLight(0xffedcb, 2.3)
  light.position.set(-2, 4, 1)
  scene.add(light, new T.HemisphereLight(0xfff9ed, 0xad906e, 1.45))
}
export function model(canvas, top) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  })
  if (!gl) return null
  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  })
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 400000)
  const monuments = new T.Scene()
  landmarks(monuments)
  const over = new T.WebGLRenderer({
    canvas: top,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  })
  const chunks = new Map()
  function load(data) {
    for (const b of data.build) {
      const x = Math.floor(b[1] / 800),
        y = Math.floor(b[2] / 800),
        key = x + ',' + y
      if (!chunks.has(key))
        chunks.set(key, { x: x * 800 + 400, y: y * 800 + 400, items: [] })
      chunks.get(key).items.push(b)
    }
  }
  function draw(cam, w, h, dpr) {
    const { x, y, angle, elev, s } = cam
    if (
      canvas.width !== Math.floor(w * dpr) ||
      canvas.height !== Math.floor(h * dpr)
    ) {
      renderer.setPixelRatio(dpr)
      renderer.setSize(w, h, false)
      over.setPixelRatio(dpr)
      over.setSize(w, h, false)
    }
    const a = Math.sin(angle),
      b = Math.cos(angle),
      c = Math.sin(elev),
      d = Math.cos(elev)
    camera.left = -w / (2 * s)
    camera.right = -camera.left
    camera.top = h / (2 * s)
    camera.bottom = -camera.top
    camera.position.set(x + a * d * 180000, c * 180000, y + b * d * 180000)
    camera.up.set(-a * c, d, -b * c)
    camera.lookAt(x, 0, y)
    camera.updateProjectionMatrix()
    for (const v of chunks.values()) {
      const dx = v.x - x,
        dy = v.y - y
      const show =
        Math.abs(dx * b - dy * a) < w / (2 * s) + 680 &&
        Math.abs(dx * a + dy * b) < h / (2 * s * c) + 850
      if (show && !v.mesh) {
        v.mesh = cityBlock(v.items)
        scene.add(v.mesh)
      }
      if (v.mesh) v.mesh.visible = show
    }
    renderer.render(scene, camera)
    over.render(monuments, camera)
  }
  return {
    load,
    draw,
    dispose() {
      for (const part of [scene, monuments])
        part.traverse((o) => {
          o.geometry?.dispose()
          o.material?.dispose()
        })
      renderer.dispose()
      over.dispose()
    },
  }
}
