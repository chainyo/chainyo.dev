import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  Scene,
  ShaderMaterial,
  Texture,
  Vector3,
  MathUtils,
} from "three";
import { height, width } from "./terrain";

type Section = [y: number, left: number, right: number, depth: number];

// Cross sections follow the painted silhouette. Depth is measured from the joint.
function surface(rows: Section[], origin: Vector3, material: ShaderMaterial) {
  const pos: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  const sides = 24;
  rows.forEach(([y, left, right, depth], row) => {
    for (let i = 0; i <= sides; i++) {
      const angle = (Math.PI * i) / sides;
      const x = MathUtils.lerp(left, right, (1 - Math.cos(angle)) * 0.5);
      pos.push(x - origin.x, height - y - origin.y, depth * Math.sin(angle));
      uv.push(x / width, 1 - y / height);
      if (!row || !i) continue;
      const j = row * (sides + 1) + i;
      indices.push(j - sides - 2, j - 1, j, j - sides - 2, j, j - sides - 1);
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new Mesh(geometry, material);
}

export function cartographer(scene: Scene, day: Texture) {
  const uniforms = { day: { value: day }, time: { value: 0 }, opacity: { value: 1 } };
  const oil = new ShaderMaterial({
    uniforms,
    side: DoubleSide,
    transparent: true,
    vertexShader: `
      varying vec2 paintUV;
      varying float shade;
      void main(){
        paintUV=uv;
        shade=dot((normalMatrix*normal)-normal,vec3(-.2,.25,.1));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      uniform sampler2D day;
      uniform float time,opacity;
      varying vec2 paintUV;
      varying float shade;
      void main(){
        vec3 color=texture2D(day,paintUV).rgb;
        vec2 xy=vec2(paintUV.x,1.-paintUV.y)*vec2(1672.,941.);
        float sun=.5+.5*sin(xy.x*.016-xy.y*.009+time*.78+sin(time*.41));
        color *= 1.+shade+smoothstep(535.,670.,xy.y)*(.24*sun-.12);
        gl_FragColor=vec4(color,opacity);
      }
    `,
  });
  function joint(parent: Group | Scene, x: number, y: number, z: number, rows: Section[]) {
    const origin = new Vector3(x, height - y, z);
    const bone = new Group();
    bone.position.copy(parent.worldToLocal(origin.clone()));
    bone.add(surface(rows, origin, oil));
    parent.add(bone);
    return bone;
  }
  const coat = joint(scene, 1562, 853, 0, [
    [565, 1542, 1572, 0],
    [569, 1534, 1605, 5],
    [580, 1512, 1641, 17],
    [593, 1492, 1667, 28],
    [609, 1472, 1700, 39],
    [629, 1460, 1700, 46],
    [665, 1445, 1700, 54],
    [692, 1438, 1700, 60],
    [711, 1437, 1700, 61],
    [729, 1418, 1700, 64],
    [749, 1398, 1700, 66],
    [757, 1396, 1700, 68],
    [768, 1401, 1700, 66],
    [787, 1370, 1700, 60],
    [835, 1359, 1700, 46],
    [867, 1300, 1700, 30],
    [960, 1210, 1700, 5],
  ]);
  const head = joint(coat, 1539, 569, 49, [
    [464, 1516, 1527, 2],
    [468, 1497, 1539, 11],
    [475, 1490, 1554, 23],
    [484, 1483, 1570, 35],
    [495, 1473, 1583, 44],
    [504, 1470, 1591, 51],
    [511, 1476, 1596, 55],
    [517, 1484, 1598, 57],
    [522, 1482, 1598, 56],
    [528, 1482, 1596, 55],
    [535, 1486, 1593, 52],
    [541, 1485, 1586, 47],
    [545, 1483, 1577, 43],
    [549, 1488, 1580, 40],
    [557, 1487, 1586, 39],
    [564, 1485, 1588, 32],
    [572, 1484, 1530, 26],
    [582, 1483, 1514, 21],
    [591, 1481, 1506, 14],
    [597, 1488, 1498, 3],
  ]);
  const wrist = joint(coat, 1453, 655, -22, [
    [596, 1418, 1421, 1],
    [603, 1416, 1422, 4],
    [608, 1411, 1423, 7],
    [611, 1404, 1428, 9],
    [618, 1399, 1437, 14],
    [626, 1396, 1444, 16],
    [633, 1395, 1450, 17],
    [639, 1394, 1454, 16],
    [645, 1400, 1460, 15],
    [649, 1401, 1462, 13],
    [654, 1426, 1466, 10],
    [667, 1440, 1460, 4],
  ]);
  const pivot = joint(wrist, 1408, 642, -24, [
    [639, 1401, 1413, 2],
    [649, 1402, 1415, 2],
    [653, 1404, 1415, 1],
  ]);
  const leg = joint(pivot, 1407, 641, -23, [
    [639, 1399, 1406, 2],
    [650, 1396, 1402, 2],
    [700, 1377, 1379, 1],
  ]);
  joint(pivot, 1413, 641, -23, [
    [639, 1409, 1415, 2],
    [650, 1411, 1416, 2],
    [700, 1415, 1418, 1],
  ]);

  const point = new Vector3();
  function pose(time: number, progress: number) {
    const weight = 1 - MathUtils.smoothstep(progress, 0.025, 0.165);
    const beat = time % 10;
    const nod = MathUtils.smoothstep(beat, 0.45, 2.1) - MathUtils.smoothstep(beat, 6.6, 8.5);
    const reach = MathUtils.smoothstep(beat, 1.8, 3.8) - MathUtils.smoothstep(beat, 5, 6.65);
    const breath = Math.sin(time * 1.52);
    uniforms.time.value = time;
    uniforms.opacity.value = 1 - MathUtils.smoothstep(progress, 0.14, 0.17);
    coat.visible = uniforms.opacity.value > 0;
    coat.rotation.z = (0.009 * breath + 0.012 * nod) * weight;
    coat.rotation.x = 0.021 * breath * weight;
    head.rotation.z = (0.142 * nod - 0.023 + 0.012 * breath) * weight;
    head.rotation.y = (0.045 - 0.131 * nod) * weight;
    wrist.rotation.z = (-0.145 * reach + 0.025 * Math.sin(time * 2.7)) * weight;
    wrist.rotation.y = 0.18 * reach * weight;
    pivot.rotation.z = (0.18 * reach + 0.024 * Math.sin(time * 2.1)) * weight;
    leg.rotation.z = -0.135 * reach * weight;
    return leg.localToWorld(point.set(-29, -59, 1));
  }
  return { head, pose };
}
