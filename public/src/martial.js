// Articulated fighters in local coordinates. +Z faces the opponent.
// Radii, joint spacing and silhouettes differ by build; the solver is shared.
import { Piece } from './piece.js';

const ink = 0x0e1120,
  white = 0xf4f7ff,
  gold = 0xffae13,
  scarlet = 0xf82339,
  blue = 0x174bff;
const palette = {
  seoyun: {
    skin: 0xffbb88,
    shadow: 0xc96745,
    hair: 0x161524,
    cloth: white,
    accent: blue,
    alt: [0x202842, 0xff4a5e],
    size: 0.91,
  },
  kangho: {
    skin: 0xefa36e,
    shadow: 0xb25e44,
    hair: 0x1b1822,
    cloth: 0x1741dd,
    accent: scarlet,
    alt: [white, 0xc52139],
    size: 1.16,
  },
  rio: {
    skin: 0x964c32,
    shadow: 0x633025,
    hair: 0x191321,
    cloth: ink,
    accent: gold,
    alt: [0xe52933, white],
    size: 1.06,
  },
  narin: {
    skin: 0xe4945c,
    shadow: 0x994835,
    hair: 0x321923,
    cloth: 0x00ab78,
    accent: gold,
    alt: [0x9e2398, 0xffda5c],
    size: 0.94,
  },
};
const band = (piece, c, y0, y1, w, d = w, z = 0) =>
  piece.shell(c, [
    [y0, w, d, z],
    [y1, w, d, z],
  ]);
function face(base, material, c) {
  const { skin, shadow, hair, tkd, judo, box, accent } = c;
  const head = new Piece(base, c.tkd);
  head.shell(
    skin,
    [
      [-0.164, judo ? 0.092 : 0.057, 0.084, 0.079],
      [-0.097, judo ? 0.158 : 0.132, 0.153, 0.033],
      [-0.008, 0.155, 0.168, 0.026],
      [0.117, 0.147, 0.147, 0.013],
      [0.179, 0.107, 0.119],
    ],
    tkd ? 24 : 12,
  );
  if (tkd) {
    for (const side of [-1, 1]) {
      head.oval(skin, side * 0.093, -0.045, 0.151, 0.057, 0.048, 0.038, 0, side * 0.35, 0, 16);
    }
  }
  // Profile, angled eyelids and a small highlight read in the side-on camera.
  head.shell(
    skin,
    [
      [-0.066, 0.026, 0.025, 0.188],
      [-0.052, 0.024, 0.037, 0.19],
      [0.019, 0.011, 0.023, 0.172],
    ],
    6,
  );
  head.box(shadow, 0, -0.109, 0.186, 0.081, 0.009, 0.01);
  head.box(ink, 0, -0.105, 0.187, 0.072, 0.006, 0.009);
  for (const s of [-1, 1]) {
    head.oval(skin, s * 0.154, -0.022, 0.007, 0.026, 0.045, 0.029, 0, 0, 0, 7);
    head.oval(shadow, s * 0.165, -0.018, 0.015, 0.017, 0.026, 0.013, 0, 0, 0, 6);
    if (tkd) {
      head.oval(0x301b22, s * 0.077, 0.006, 0.174, 0.052, 0.019, 0.011, 0, s * 0.43, s * 0.16, 16);
      head.oval(white, s * 0.077, 0.001, 0.183, 0.046, 0.015, 0.009, 0, s * 0.43, s * 0.16, 16);
      head.oval(0x392c30, s * 0.064, 0.003, 0.194, 0.016, 0.017, 0.007, 0, s * 0.42, 0, 16);
      head.oval(white, s * 0.061, 0.009, 0.201, 0.004, 0.005, 0.003);
    } else {
    head.box(0x301b22, s * 0.077, 0.006, 0.174, 0.103, 0.037, 0.014, 0, s * 0.43, s * 0.16);
    head.box(white, s * 0.077, 0.001, 0.182, 0.096, 0.033, 0.014, 0, s * 0.43, s * 0.16);
    head.box(ink, s * 0.064, 0.003, 0.194, 0.033, 0.036, 0.012, 0, s * 0.42);
    head.box(white, s * 0.064, 0.009, 0.203, 0.009, 0.011, 0.006, 0, s * 0.42);
    }
    head.box(hair, s * 0.077, 0.041, 0.18, 0.121, judo ? 0.032 : 0.019, 0.022, 0, s * 0.44, s * 0.29);
  }
  head.shell(
    hair,
    [
      [-0.12, 0.104, 0.089, -0.066],
      [-0.024, 0.16, 0.12, -0.048],
      [0.068, 0.173, 0.187, 0.004],
      [0.151, 0.161, 0.171, 0.003],
      [0.2, 0.094, 0.118, -0.018],
    ],
    12,
  );
  if (tkd || judo) {
    for (let i = 0; i < 5; i++) {
      const side = (i - 2) * 0.042;
      head.shell(
        hair,
        [
          [0.026 + 0.02 * Math.cos(i * 3), 0.002, 0.003, 0.197 - Math.abs(side) * 0.27, side + 0.038],
          [0.096, 0.044, 0.034, 0.172 - Math.abs(side) * 0.25, side],
          [0.159, 0.03, 0.032, 0.103, side - 0.018],
        ],
        5,
      );
    }
  }
  if (box) {
    for (let i = -2; i < 3; i++)
      for (let j = -1; j <= 1; j++)
        head.oval(hair, 0.063 * i, 0.188 - 0.009 * i * i, 0.096 * j, 0.062, 0.075, 0.073, 0, 0, 0, 6);
  } else if (judo) {
    for (let j = -2; j <= 2; j++)
      for (const z of [-0.074, 0.049, 0.126])
        head.shell(
          hair,
          [
            [0.102, 0.064, 0.066, z, j * 0.055],
            [0.193, 0.045, 0.054, z - 0.025, j * 0.059],
            [0.245 - 0.008 * j * j + 0.012 * Math.sin(4 * j + z * 28), 0.001, 0.002, z - 0.053, j * 0.064],
          ],
          5,
        );
  } else {
    for (const s of [-1, 1]) {
      head.shell(
        hair,
        [
          [-0.117, 0.009, 0.013, 0.095, s * 0.142],
          [0.068, 0.044, 0.046, 0.083, s * 0.139],
          [0.161, 0.031, 0.047, 0.044, s * 0.103],
        ],
        6,
      );
      head.shell(
        hair,
        [
          [0.004, 0.005, 0.007, 0.202, s * 0.116],
          [0.106, 0.058, 0.04, 0.175, s * 0.076],
          [0.194, 0.045, 0.054, 0.107, s * 0.018],
        ],
        6,
      );
    }
    if (!tkd) {
      head.oval(hair, 0, 0.178, -0.154, 0.132, 0.137, 0.13);
      head.oval(0x593329, 0, 0.22, -0.163, 0.124, 0.084, 0.106);
    }
  }
  if (!tkd && !judo) band(head, box ? accent : scarlet, 0.069, 0.119, 0.181, 0.211, 0.003);
  head.scale.setScalar(tkd ? 1.04 : judo ? 1.088 : 1.104);
  head.seal(material);
  let tail;
  if (tkd || (!box && !judo)) {
    tail = new Piece(head, c.tkd);
    tail.position.set(0, tkd ? 0.144 : 0.09, -0.166);
    if (tkd) {
      tail.oval(accent, 0, 0.007, -0.022, 0.081, 0.066, 0.06);
      tail.shell(hair, [
        [-0.54, 0.023, 0.032, -0.326, 0.026],
        [-0.399, 0.081, 0.086, -0.253],
        [-0.169, 0.108, 0.104, -0.228],
        [-0.054, 0.119, 0.128, -0.18],
        [0.068, 0.111, 0.121, -0.116],
        [0.099, 0.04, 0.048, -0.114],
      ]);
    }
    for (const s of [-1, 1]) {
      const ribbon = tkd ? accent : scarlet;
      // Both streamers share the knot and a continuous tapered centreline.
      tail.shell(
        ribbon,
        [
          [-0.37 + s * 0.045, 0.009, 0.013, -0.553, s * 0.188],
          [-0.258, 0.029, 0.021, -0.47, s * 0.167],
          [-0.119, 0.034, 0.035, -0.312, s * 0.142],
          [-0.045, 0.036, 0.044, -0.158, s * 0.11],
          [0.008, 0.033, 0.049, -0.041, s * 0.048],
        ],
        6,
      );
    }
    tail.seal(material);
  }
  return { head, tail };
}

function body(base, material, c) {
  const { skin, cloth, accent, size, tkd, judo, gi, box } = c;
  const hip = new Piece(base, c.tkd);
  hip.shell(cloth, [
    [-0.129, 0.237, 0.152],
    [0.014, 0.249, 0.173],
    [0.165, 0.205, 0.144],
  ]);
  if (gi) {
    hip.shell(cloth, [
      [-0.13, 0.294, 0.213],
      [0.004, 0.269, 0.186],
      [0.144, 0.234, 0.166],
    ]);
    hip.box(tkd ? accent : 0x10247c, 0, 0.012, 0.185, 0.041, 0.251, 0.027, 0.08, 0, -0.43);
    band(hip, ink, 0.065, 0.15, 0.272, 0.208);
    hip.box(ink, 0.003, 0.108, 0.211, 0.11, 0.086, 0.075, 0, 0, 0.14);
    for (const s of [-1, 1]) {
      hip.box(ink, s * 0.098, -0.042, 0.242, 0.072, 0.326, 0.031, -0.12, 0, s * 0.48);
      hip.box(gold, s * 0.153, -0.163, 0.272, 0.073, 0.012, 0.012, -0.12, 0, s * 0.48);
    }
  } else {
    band(hip, accent, 0.04, 0.158, 0.241, 0.182);
    band(hip, cloth, 0.079, 0.101, 0.248, 0.188);
    hip.box(ink, 0, 0.093, 0.187, 0.147, 0.086, 0.032);
    hip.box(accent, 0, 0.093, 0.208, 0.057, 0.053, 0.012, 0, 0, 0.79);
  }
  hip.scale.x = size;
  hip.seal(material);
  const jacket = new Piece(base, c.tkd);
  jacket.shell(gi ? cloth : skin, [
    [0.081, 0.213, 0.151],
    [0.189, 0.204, 0.156],
    [0.35, 0.241, 0.184],
    [0.505, 0.295, 0.199],
    [0.588, 0.266, 0.158],
    [0.647, 0.129, 0.112],
  ]);
  jacket.shell(skin, [
    [0.56, 0.137, 0.116],
    [0.699, 0.104, 0.098],
    [0.86, 0.094, 0.092, 0.029],
  ]);
  if (gi) {
    jacket.shell(cloth, [
      [0.108, 0.25, 0.186],
      [0.242, 0.232, 0.16],
      [0.471, 0.314, 0.214],
      [0.593, 0.307, 0.184],
      [0.666, 0.151, 0.139],
    ]);
    jacket.shell(judo ? white : skin, [
      [0.395, 0.031, 0.024, 0.205],
      [0.556, 0.129, 0.051, 0.166],
      [0.641, 0.119, 0.061, 0.107],
    ]);
    if (tkd) {
      const seam = c.altMode ? 0x38425a : 0xd6dce5;
      for (const side of [-1, 1]) {
        jacket.box(seam, side * 0.18, 0.29, 0.157, 0.009, 0.17, 0.008, -0.08, side * 0.38, side * 0.12);
      }
      jacket.box(seam, 0, 0.127, 0.18, 0.34, 0.012, 0.012);
    }
    const lapel = tkd ? ink : c.altMode ? 0xcad7ee : 0x072489;
    for (const s of [-1, 1]) {
      jacket.box(lapel, s * 0.083, 0.517, 0.197, 0.072, 0.336, 0.048, -0.234, 0, -s * 0.5);
      jacket.box(accent, s * 0.219, 0.621, 0.008, 0.087, 0.045, 0.266, 0, s * 0.13, -s * 0.26);
      jacket.box(accent, s * 0.188, 0.475, -0.181, 0.05, 0.189, 0.034, 0, -s * 0.36, s * 0.19);
    }
    if (judo) jacket.box(lapel, -0.051, 0.259, 0.197, 0.076, 0.235, 0.046, 0.081, 0, -0.52);
    jacket.box(accent, -0.205, 0.49, 0.166, 0.076, 0.081, 0.025, 0, -0.54, 0.2);
    jacket.box(white, -0.214, 0.496, 0.18, 0.04, 0.042, 0.02, 0, -0.54, 0.2);
  } else {
    jacket.shell(cloth, [
      [0.126, 0.221, 0.174],
      [0.23, 0.224, 0.171],
      [0.39, 0.26, 0.202],
      [0.509, 0.289, 0.215],
      [0.553, 0.23, 0.169],
    ]);
    band(jacket, accent, box ? 0.177 : 0.246, box ? 0.207 : 0.281, 0.242, 0.184);
    for (const s of [-1, 1]) {
      jacket.box(cloth, s * 0.186, 0.565, 0, 0.104, 0.139, 0.287, 0, 0, -s * 0.28);
      jacket.box(accent, s * 0.132, 0.563, 0.163, 0.034, 0.208, 0.036, -0.437, 0, -s * 0.457);
      jacket.box(accent, s * 0.201, 0.396, -0.14, 0.038, 0.275, 0.029, -0.18, -s * 0.37, -s * 0.33);
      jacket.box(accent, s * 0.036, 0.368, 0.209, 0.031, 0.111, 0.022, 0.06, 0, -0.42);
    }
    jacket.box(accent, 0, 0.49, 0.213, 0.18, 0.031, 0.02);
  }
  jacket.scale.x = size;
  jacket.seal(material);
  return { hip, jacket, ...face(base, material, c) };
}

function limbs(base, material, c, s) {
  const { skin, shadow, cloth, accent, size, gi, tkd, judo, box } = c;
  const upper = new Piece(base, c.tkd);
  upper.oval(gi ? cloth : skin, 0, 0.044, 0, 0.136, 0.139, 0.137);
  upper.shell(gi ? cloth : skin, [
    [0.015, 0.119, 0.119],
    [0.132, 0.134, 0.135],
    [0.265, gi ? 0.137 : 0.119, gi ? 0.141 : 0.114],
    [0.413, gi ? 0.129 : 0.084, gi ? 0.118 : 0.09],
  ]);
  if (gi) {
    for (const z of [-0.044, 0.044]) upper.box(accent, s * 0.123, 0.211, z, 0.022, 0.344, 0.034);
  } else if (!box) {
    band(upper, scarlet, 0.16, 0.215, 0.144);
    band(upper, gold, 0.179, 0.196, 0.149);
  }
  upper.scale.x = upper.scale.z = size;
  upper.seal(material);
  const fore = new Piece(base, c.tkd);
  fore.oval(gi ? cloth : skin, 0, 0, 0, gi ? 0.123 : 0.09, 0.107, gi ? 0.12 : 0.091);
  fore.shell(gi ? cloth : skin, [
    [0.003, 0.093, 0.096],
    [0.098, gi ? 0.139 : 0.104, gi ? 0.134 : 0.112],
    [0.212, gi ? 0.129 : 0.08, gi ? 0.126 : 0.086],
    [0.329, 0.059, 0.061],
  ]);
  if (gi) {
    band(fore, cloth, 0.183, 0.278, 0.128);
    band(fore, tkd ? accent : c.altMode ? 0xb3c3da : 0x0f288b, 0.227, 0.242, 0.132);
  }
  const glove = box ? (c.altMode ? blue : scarlet) : tkd ? accent : white;
  band(fore, box ? ink : glove, gi ? 0.275 : 0.19, 0.369, box ? 0.104 : 0.083);
  band(fore, box ? white : ink, 0.296, 0.313, box ? 0.108 : 0.086);
  if (box) {
    fore.oval(glove, 0, 0.434, 0, 0.153, 0.179, 0.152);
    fore.oval(glove, -s * 0.113, 0.403, 0.055, 0.063, 0.089, 0.082);
    fore.oval(ink, 0, 0.415, 0.092, 0.113, 0.105, 0.071);
    fore.box(white, 0, 0.41, -0.151, 0.076, 0.028, 0.011, 0, 0, 0.47);
  } else {
    fore.oval(tkd ? glove : skin, 0, 0.407, 0, 0.092, 0.115, 0.092);
    fore.oval(skin, -s * 0.079, 0.394, 0.035, 0.039, 0.079, 0.042);
    for (let k = -1.5; k <= 1.5; k++)
      fore.box(skin, k * 0.04, 0.483, 0.021, 0.036, judo ? 0.115 : 0.066, 0.094, judo ? 0.35 : 0.23);
    fore.box(glove, 0, 0.411, -0.056, 0.173, 0.108, 0.083);
  }
  fore.seal(material);

  const thigh = new Piece(base, c.tkd);
  thigh.shell(gi ? cloth : skin, [
    [-0.063, 0.125, 0.122],
    [0.102, 0.144, 0.153],
    [0.309, 0.131, 0.141],
    [0.496, 0.094, 0.088],
    [0.557, 0.086, 0.078],
  ]);
  if (gi) {
    thigh.shell(cloth, [
      [0.06, 0.153, 0.159],
      [0.199, 0.163, 0.166],
      [0.392, 0.147, 0.142],
      [0.531, 0.121, 0.129],
    ]);
    if (tkd) thigh.box(accent, s * 0.159, 0.243, 0, 0.018, 0.299, 0.032);
  } else {
    const hem = box ? 0.369 : 0.245;
    thigh.shell(cloth, [
      [-0.058, 0.139, 0.148],
      [0.105, 0.157, 0.171],
      [hem, 0.168, 0.177],
    ]);
    band(thigh, accent, hem - 0.047, hem, 0.172, 0.181);
    thigh.box(accent, s * 0.154, hem * 0.46, 0, 0.022, hem, 0.105);
    thigh.box(cloth, s * 0.167, hem * 0.46, 0, 0.021, hem, 0.036);
  }
  thigh.scale.x = thigh.scale.z = size;
  thigh.seal(material);
  const shin = new Piece(base, c.tkd);
  shin.oval(gi ? cloth : skin, 0, 0.01, 0, gi ? 0.124 : 0.096, 0.115, gi ? 0.13 : 0.104);
  shin.shell(gi ? cloth : skin, [
    [0.014, 0.105, 0.111],
    [0.139, gi ? 0.139 : 0.102, gi ? 0.136 : 0.116],
    [0.282, gi ? 0.128 : 0.079, gi ? 0.121 : 0.082],
    [0.421, gi ? 0.118 : 0.065, gi ? 0.109 : 0.069],
    [0.503, 0.066, 0.06],
  ]);
  if (gi) {
    band(shin, cloth, 0.337, 0.436, 0.122);
    band(shin, tkd ? 0xc2cedd : accent, 0.379, 0.398, 0.126);
  } else {
    band(shin, box ? cloth : white, box ? 0.177 : 0.358, 0.49, box ? 0.101 : 0.081);
    band(shin, box ? accent : scarlet, box ? 0.18 : 0.373, box ? 0.212 : 0.389, box ? 0.103 : 0.084);
  }
  shin.seal(material);
  const shoe = new Piece(base, c.tkd);
  shoe.shell(box ? ink : skin, [
    [-0.144, 0.091, 0.185, 0.074],
    [-0.098, 0.108, 0.203, 0.075],
    [-0.052, 0.099, 0.201, 0.072],
    [0.019, 0.073, 0.098, 0.012],
    [0.092, 0.071, 0.067],
  ]);
  if (!box) {
    for (let i = -2; i <= 2; i++) shoe.oval(skin, i * 0.035, -0.097, 0.248, 0.022, 0.034, 0.039, 0, 0, 0, 6);
    shoe.box(shadow, 0, -0.126, 0.225, 0.144, 0.009, 0.02);
  }
  if (!judo) {
    const boot = box ? cloth : tkd ? accent : white;
    shoe.shell(boot, [
      [-0.135, 0.109, 0.126, 0.089],
      [-0.045, 0.112, 0.139, 0.092],
      [0.044, 0.08, 0.099, 0.016],
      [0.108, 0.083, 0.072],
    ]);
    if (box) {
      shoe.oval(cloth, 0, -0.055, 0.194, 0.11, 0.085, 0.112);
      band(shoe, accent, -0.144, -0.108, 0.116, 0.224, 0.088);
      for (const y of [0, 0.036, 0.072]) shoe.box(accent, 0, y, 0.16 - y, 0.115, 0.018, 0.049, 0.65);
    } else band(shoe, tkd ? white : scarlet, 0.026, 0.048, 0.089, 0.102, 0.016);
  }
  shoe.seal(material);
  return { upper, fore, thigh, shin, shoe, s };
}
export function martialArtist(base, material, style, alternate) {
  const c = {
    ...palette[style],
    tkd: style === 'seoyun',
    judo: style === 'kangho',
    box: style === 'rio',
    gi: style === 'seoyun' || style === 'kangho',
    altMode: alternate,
  };
  if (alternate) [c.cloth, c.accent] = c.alt;
  return {
    ...body(base, material, c),
    shoulderWidth: c.size * 0.278,
    sides: [-1, 1].map((s) => limbs(base, material, c, s)),
  };
}
