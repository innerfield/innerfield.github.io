import { NodeIO } from '@gltf-transform/core';
import * as THREE from 'three';
import fs from 'fs';
const [src, dst, ang] = process.argv.slice(2);
const doc = await new NodeIO().read(src);
const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0];
const pos = prim.getAttribute('POSITION').getArray(), idx = prim.getIndices().getArray();
const g = new THREE.BufferGeometry();
g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
g.computeBoundingBox();
const bb = g.boundingBox, H = bb.max.y - bb.min.y, ctr = bb.getCenter(new THREE.Vector3());
const e = new THREE.EdgesGeometry(g, +ang).attributes.position.array;
// normalise: centred, height 1; x, y, z quantised to int16 over [-1, 1]
const q = new Int16Array(e.length);
for (let i = 0; i < e.length; i += 3) { q[i] = Math.round((e[i] - ctr.x) / H * 32767); q[i + 1] = Math.round((e[i + 1] - ctr.y) / H * 32767); q[i + 2] = Math.round((e[i + 2] - ctr.z) / H * 32767); }
const W = (bb.max.x - bb.min.x) / H, D = (bb.max.z - bb.min.z) / H;
// the mesh itself, for hiding the lines behind it: vertices quantised the same way, 16-bit indices
const vq = new Int16Array(pos.length);
for (let i = 0; i < pos.length; i += 3) { vq[i] = Math.round((pos[i] - ctr.x) / H * 32767); vq[i + 1] = Math.round((pos[i + 1] - ctr.y) / H * 32767); vq[i + 2] = Math.round((pos[i + 2] - ctr.z) / H * 32767); }
const iq = Uint16Array.from(idx);
fs.writeFileSync(dst, JSON.stringify({ w: +W.toFixed(4), d: +D.toFixed(4), seg: q.length / 6, p: Buffer.from(q.buffer).toString('base64'),
  v: Buffer.from(vq.buffer).toString('base64'), i: Buffer.from(iq.buffer).toString('base64') }));
console.log(dst, 'triangles', idx.length / 3, 'segments', q.length / 6, 'bytes', fs.statSync(dst).size);
