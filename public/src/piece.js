import * as T from '../vendor/three.module.min.js';
const { sin, cos } = Math,
  TAU = 2 * Math.PI;
// Merge the geometry of each rigid part to keep the number of draw calls low.
export class Piece extends T.Group {
  constructor(parent, smooth = false) {
    super();
    parent.add(this);
    this.vertices = [];
    this.colors = [];
    this.smooth = smooth;
    this.normals = [];
  }
  addGeometry(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const col = new T.Color(color);
    geo.rotateX(rx);
    geo.rotateY(ry);
    geo.rotateZ(rz);
    geo.translate(x, y, z);
    if (this.smooth && !geo.attributes.normal) geo.computeVertexNormals();
    const normals = geo.attributes.normal;
    const pts = geo.attributes.position,
      idx = geo.index;
    for (let i = 0; i < (idx ? idx.count : pts.count); i++) {
      let j = idx ? idx.getX(i) : i;
      this.vertices.push(pts.getX(j), pts.getY(j), pts.getZ(j));
      this.colors.push(col.r, col.g, col.b);
      if (this.smooth) this.normals.push(normals.getX(j), normals.getY(j), normals.getZ(j));
    }
    geo.dispose();
  }
  box(c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    this.addGeometry(new T.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz);
  }
  oval(c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, n = 10) {
    this.addGeometry(new T.SphereGeometry(1, n, 7).scale(w, h, d), c, x, y, z, rx, ry, rz);
  }
  // rows: [height, half width, half depth, depth offset, side offset]
  shell(c, rows, n = 10) {
    const v = [],
      ix = [];
    for (let [j, [y, w, d, z = 0, x = 0]] of rows.entries()) {
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) * TAU) / n;
        v.push(x + w * sin(a), y, z + d * cos(a));
        if (j) {
          let l = j * n + i,
            r = j * n + ((i + 1) % n);
          ix.push(l - n, r - n, l, l, r - n, r);
        }
      }
    }
    const top = (rows.length - 1) * n;
    for (let i = 1; i < n - 1; i++) ix.push(0, i + 1, i, top, top + i, top + i + 1);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    g.setIndex(ix);
    this.addGeometry(g, c);
  }
  seal(material) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(this.vertices, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    if (this.smooth) geo.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3));
    else geo.computeVertexNormals();
    this.surface = new T.Mesh(geo, material);
    this.add(this.surface);
    delete this.vertices;
    delete this.colors;
    delete this.normals;
    return this;
  }
}
