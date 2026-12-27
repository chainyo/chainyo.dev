import { PlaneGeometry, MathUtils, Ray, Vector3 } from "three";

export const width = 1672,
  height = 941;
export const pitch = Math.PI / 6;
const margin = 120;

// Each row gives the image positions of one ridge from left to right.
const columns = [0, 205, 385, 520, 620, 764, 870, 910, 1040, 1112, 1220, 1310, 1380, 1445, 1560, width];
const ridges = [
  [475, 403, 302, 268, 224, 201, 188, 184, 183, 162, 190, 185, 176, 149, 181, 186],
  [530, 441, 380, 359, 317, 261, 233, 214, 257, 276, 270, 245, 196, 149, 204, 236],
  [560, 490, 449, 388, 355, 375, 352, 338, 294, 302, 272, 279, 257, 221, 294, 342],
  [590, 517, 472, 496, 452, 387, 362, 382, 378, 347, 311, 285, 290, 302, 354, 390],
  [672, 636, 612, 570, 582, 514, 488, 464, 411, 389, 369, 413, 367, 302, 384, 427],
  [774, 715, 674, 696, 647, 555, 500, 494, 536, 550, 567, 522, 477, 509, 552, 568],
  [807, 765, 747, 685, 721, 782, 805, 800, 819, 777, 732, 644, 637, 653, 644, 719],
  [950, 910, 835, 765, 721, 802, 843, 859, 876, 813, 749, 778, 803, 775, 791, 824],
];

function sample(row: number[], x: number) {
  const end = columns.findIndex((c) => c >= x);
  if (end < 0) return row[row.length - 1];
  if (!end) return row[0];
  const start = end - 1;
  return MathUtils.mapLinear(x, columns[start], columns[end], row[start], row[end]);
}

export function terrain() {
  const across = 384,
    steps = 28;
  const rows = (ridges.length + 1) * steps;
  const surface = new PlaneGeometry(1, 1, across, rows);
  const { position, uv } = surface.attributes;
  for (let i = 0; i <= across; i++) {
    const x = ((width + 2 * margin) * i) / across - margin;
    const profile = [-175, ...ridges.map((row) => sample(row, x)), height + 175];
    for (let j = 0; j <= rows; j++) {
      const strip = Math.min(profile.length - 2, Math.floor(j / steps));
      const t = j / steps - strip;
      const folds =
        9 * Math.sin(x * 0.044 + j * 0.09) +
        5 * Math.sin(x * 0.095 - j * 0.11) +
        2 * Math.sin(x * 0.314 + j * 0.37);
      const valley = strip === 0 || strip === ridges.length ? 0 : (38 + folds) * Math.sin(t * Math.PI);
      const y = MathUtils.lerp(profile[strip], profile[strip + 1], t) + valley;
      const z = (j / rows - 0.5) * 1850;
      // Solve for elevation at the reference camera angle.
      const elevation = (height / 2 - y + z * Math.sin(pitch)) / Math.cos(pitch);
      const index = j * (across + 1) + i;
      position.setXYZ(index, x - width / 2, elevation, z);
      uv.setXY(index, x / width, 1 - y / height);
    }
  }
  surface.computeVertexNormals();
  return surface;
}

export function markerPoint(surface: PlaneGeometry, ray: Ray) {
  const { widthSegments: columns, heightSegments: rows } = surface.parameters;
  const column = Math.floor(columns * (.5 + ray.origin.x / (width + 2 * margin)));
  const vertices = surface.getAttribute("position");
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), d = new Vector3();
  const hit = new Vector3();
  // The initial camera looks along one column. Test the nearest row first.
  for (let row = rows - 1; row >= 0; row--) {
    const index = row * (columns + 1) + column;
    a.fromBufferAttribute(vertices, index);
    b.fromBufferAttribute(vertices, index + columns + 1);
    c.fromBufferAttribute(vertices, index + columns + 2);
    d.fromBufferAttribute(vertices, index + 1);
    if (ray.intersectTriangle(b, c, d, false, hit) || ray.intersectTriangle(a, b, d, false, hit))
      return hit;
  }
  throw new Error("The marker is outside the terrain.");
}
