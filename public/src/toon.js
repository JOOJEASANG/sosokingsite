import * as T from '../vendor/three.module.min.js';

// Hard light breaks for the coloured fill; one shared ink hull per mesh.
// Smooth the normals only for the silhouette, leaving costume details sharp.
export function celMaterial() {
  const flash = new T.Color(0);
  const m = new T.ShaderMaterial({
    uniforms: { flash: { value: flash } },
    vertexShader: `
      attribute vec3 color;
      varying vec3 vColor;
      varying vec3 vNormal;
      void main(){
        vColor=color;
        vNormal=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform vec3 flash;
      varying vec3 vColor;
      varying vec3 vNormal;
      void main(){
        vec3 n=normalize(vNormal);
        float l=dot(n,normalize(vec3(.32,.71,.68)));
        float k=l>.58?1.16:l>.02?.89:l>-.46?.52:.29;
        vec3 lit=vColor*k+flash+vec3(.002,.004,.018)*(1.-k);
        float rim=(1.-smoothstep(.11,.30,n.z))*max(0.,n.y+.2);
        gl_FragColor=vec4(lit+vec3(.17,.28,.46)*rim,1.);
        #include <colorspace_fragment>
      }`,
  });
  m.emissive = flash;
  return m;
}
export function addInk(root) {
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    vertexShader: `
      attribute vec3 smoothNormal;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        v.xyz+=normalize(normalMatrix*smoothNormal)*.009;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `void main(){gl_FragColor=vec4(.034,.04,.098,1.);}`,
  });
  const parts = [];
  root.traverse((o) => {
    if (o.isMesh) parts.push(o);
  });
  for (const part of parts) {
    const geo = part.geometry;
    const { position, normal } = geo.attributes;
    const index = new Map(),
      perVertex = [];
    const smooth = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      const point = [position.getX(i), position.getY(i), position.getZ(i)]
        .map((v) => Math.round(v * 10000))
        .join(',');
      if (!index.has(point)) index.set(point, new T.Vector3());
      const sum = index.get(point);
      sum.add(new T.Vector3().fromBufferAttribute(normal, i));
      perVertex.push(sum);
    }
    perVertex.forEach((n, i) => {
      if (n.lengthSq() < 0.0001) n.fromBufferAttribute(normal, i);
      n.normalize().toArray(smooth, i * 3);
    });
    geo.setAttribute('smoothNormal', new T.BufferAttribute(smooth, 3));
    const outline = new T.Mesh(geo, material);
    outline.userData.outline = true;
    part.add(outline);
  }
}
