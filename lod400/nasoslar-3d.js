/**
 * ============================================================================
 * HVAC PRO — Grundfos & Wilo (6 seriya · 27 ta nasos) 1:1 Zavod 3D CAD Moduli
 * Fayl: lod400/nasoslar-3d.js
 * ============================================================================
 * Blender 4.2.9 LTS da rasmiy zavod pasportlari (nasos_zavod_pasportlar.json)
 * asosida 1:1 eksport qilingan meshlar (lod400/nasos-blender-meshes.js).
 *
 * Shartnoma:
 *   - Oqim o'qi (x=0, y=0) bo'ylab Z yo'nalishida:
 *       ports.in  = [0, 0, -L0/2]  (dir = [0, 0, -1])
 *       ports.out = [0, 0, +L0/2]  (dir = [0, 0, +1])
 *   - Y o'qi: -H1 (orqa ulitka tubi) .. +H2 (old displey/qopqoq uchi)
 *   - X o'qi: -B1 .. +B2 (ulitka va klemma qutisi kengligi)
 *   - POS_SCALE = 50000.0 (0.02 mm aniqlik, +/-655 mm diapazon, 0% non-uniform scale)
 *   - Detail: 'fine' | 'coarse'
 *   - Cutaway (✂️ Kesim): tashqi korpus kesiladi, ichki ishchi g'ildirak/rotor/val saqlanadi
 * ============================================================================
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.HvacNasoslar3D = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const PUMP_SPECS = Object.freeze({
  "grundfos-ups-25-40-180": {
    "id": "grundfos-ups-25-40-180",
    "brend": "Grundfos",
    "seriya": "UPS",
    "model": "UPS 25-40 180",
    "tur": "oddiy",
    "dn": 25,
    "rezba": "G 1½\"",
    "lenMm": 180,
    "mass": 2.6,
    "narxUsd": 86,
    "qMax": 3,
    "hMax": 4,
    "tezlik": [
      {
        "nom": "I tezlik",
        "p1": 25,
        "egri": [
          [
            0,
            2.2
          ],
          [
            0.5,
            2
          ],
          [
            1,
            1.6
          ],
          [
            1.5,
            1
          ],
          [
            1.9,
            0
          ]
        ]
      },
      {
        "nom": "II tezlik",
        "p1": 35,
        "egri": [
          [
            0,
            3.1
          ],
          [
            0.5,
            2.9
          ],
          [
            1,
            2.5
          ],
          [
            1.5,
            1.9
          ],
          [
            2,
            1.2
          ],
          [
            2.4,
            0
          ]
        ]
      },
      {
        "nom": "III tezlik",
        "p1": 45,
        "egri": [
          [
            0,
            4
          ],
          [
            0.5,
            3.8
          ],
          [
            1,
            3.4
          ],
          [
            1.5,
            2.8
          ],
          [
            2,
            2
          ],
          [
            2.5,
            1.1
          ],
          [
            3,
            0
          ]
        ]
      }
    ],
    "factory": {
      "frame": "ups100",
      "L0": 180,
      "H1": 32,
      "H2": 102,
      "H3": 134,
      "B1": 75,
      "B2": 51,
      "portType": "male_thread",
      "thread": "G 1½\"",
      "threadOD": 47.8,
      "bore": 25,
      "motorDia": 82,
      "motorLen": 72,
      "boxW": 44,
      "boxH": 84,
      "boxD": 58,
      "ribbed": false,
      "massKg": 2.6,
      "artNo": "96281384",
      "source": "Grundfos Data Booklet Series 100 (p.19)"
    }
  },
  "grundfos-ups-25-60-180": {
    "id": "grundfos-ups-25-60-180",
    "brend": "Grundfos",
    "seriya": "UPS",
    "model": "UPS 25-60 180",
    "tur": "oddiy",
    "dn": 25,
    "rezba": "G 1½\"",
    "lenMm": 180,
    "mass": 2.7,
    "narxUsd": 105,
    "qMax": 3.6,
    "hMax": 6,
    "tezlik": [
      {
        "nom": "I tezlik",
        "p1": 45,
        "egri": [
          [
            0,
            3.8
          ],
          [
            0.5,
            3.3
          ],
          [
            1,
            2.6
          ],
          [
            1.5,
            1.8
          ],
          [
            2,
            0.9
          ],
          [
            2.4,
            0
          ]
        ]
      },
      {
        "nom": "II tezlik",
        "p1": 55,
        "egri": [
          [
            0,
            5.1
          ],
          [
            0.5,
            4.7
          ],
          [
            1,
            4.1
          ],
          [
            1.5,
            3.3
          ],
          [
            2,
            2.4
          ],
          [
            2.5,
            1.3
          ],
          [
            3,
            0
          ]
        ]
      },
      {
        "nom": "III tezlik",
        "p1": 60,
        "egri": [
          [
            0,
            6
          ],
          [
            0.5,
            5.7
          ],
          [
            1,
            5.2
          ],
          [
            1.5,
            4.5
          ],
          [
            2,
            3.6
          ],
          [
            2.5,
            2.6
          ],
          [
            3,
            1.5
          ],
          [
            3.6,
            0
          ]
        ]
      }
    ],
    "factory": {
      "frame": "ups100",
      "L0": 180,
      "H1": 38,
      "H2": 96,
      "H3": 134,
      "B1": 75,
      "B2": 50,
      "portType": "male_thread",
      "thread": "G 1½\"",
      "threadOD": 47.8,
      "bore": 25,
      "motorDia": 82,
      "motorLen": 66,
      "boxW": 44,
      "boxH": 84,
      "boxD": 54,
      "ribbed": false,
      "massKg": 2.6,
      "artNo": "96281477",
      "source": "Grundfos Data Booklet Series 100 (p.24)"
    }
  },
  "grundfos-ups-25-80-180": {
    "id": "grundfos-ups-25-80-180",
    "brend": "Grundfos",
    "seriya": "UPS",
    "model": "UPS 25-80 180",
    "tur": "oddiy",
    "dn": 25,
    "rezba": "G 1½\"",
    "lenMm": 180,
    "mass": 4.5,
    "narxUsd": 340,
    "qMax": 8,
    "hMax": 8,
    "tezlik": [
      {
        "nom": "I tezlik",
        "p1": 110,
        "egri": [
          [
            0,
            5.8
          ],
          [
            1,
            5.1
          ],
          [
            2,
            4.1
          ],
          [
            3,
            2.9
          ],
          [
            4,
            1.5
          ],
          [
            5,
            0
          ]
        ]
      },
      {
        "nom": "II tezlik",
        "p1": 155,
        "egri": [
          [
            0,
            7.2
          ],
          [
            1,
            6.7
          ],
          [
            2,
            5.8
          ],
          [
            3,
            4.6
          ],
          [
            4,
            3.2
          ],
          [
            5,
            1.7
          ],
          [
            6,
            0
          ]
        ]
      },
      {
        "nom": "III tezlik",
        "p1": 165,
        "egri": [
          [
            0,
            8
          ],
          [
            1,
            7.6
          ],
          [
            2,
            6.9
          ],
          [
            3,
            5.9
          ],
          [
            4,
            4.7
          ],
          [
            5,
            3.3
          ],
          [
            6.5,
            1.5
          ],
          [
            8,
            0
          ]
        ]
      }
    ],
    "factory": {
      "frame": "ups200",
      "L0": 180,
      "H1": 46,
      "H2": 125,
      "H3": 171,
      "B1": 85,
      "B2": 62,
      "portType": "male_thread",
      "thread": "G 1½\"",
      "threadOD": 47.8,
      "bore": 25,
      "motorDia": 100,
      "motorLen": 88,
      "boxW": 52,
      "boxH": 98,
      "boxD": 70,
      "ribbed": true,
      "massKg": 4.4,
      "artNo": "95906429",
      "source": "Grundfos Data Booklet Series 100/200 (p.26)"
    }
  },
  "grundfos-ups-32-60-180": {
    "id": "grundfos-ups-32-60-180",
    "brend": "Grundfos",
    "seriya": "UPS",
    "model": "UPS 32-60 180",
    "tur": "oddiy",
    "dn": 32,
    "rezba": "G 2\"",
    "lenMm": 180,
    "mass": 2.9,
    "narxUsd": 155,
    "qMax": 4,
    "hMax": 6,
    "tezlik": [
      {
        "nom": "I tezlik",
        "p1": 50,
        "egri": [
          [
            0,
            3.8
          ],
          [
            0.5,
            3.4
          ],
          [
            1,
            2.8
          ],
          [
            1.5,
            2
          ],
          [
            2,
            1.1
          ],
          [
            2.6,
            0
          ]
        ]
      },
      {
        "nom": "II tezlik",
        "p1": 55,
        "egri": [
          [
            0,
            5.1
          ],
          [
            0.5,
            4.8
          ],
          [
            1,
            4.3
          ],
          [
            1.5,
            3.5
          ],
          [
            2,
            2.6
          ],
          [
            2.5,
            1.6
          ],
          [
            3.2,
            0
          ]
        ]
      },
      {
        "nom": "III tezlik",
        "p1": 60,
        "egri": [
          [
            0,
            6
          ],
          [
            0.5,
            5.8
          ],
          [
            1,
            5.3
          ],
          [
            1.5,
            4.7
          ],
          [
            2,
            3.9
          ],
          [
            2.5,
            3
          ],
          [
            3,
            2
          ],
          [
            4,
            0
          ]
        ]
      }
    ],
    "factory": {
      "frame": "ups100",
      "L0": 180,
      "H1": 39,
      "H2": 102,
      "H3": 141,
      "B1": 73,
      "B2": 51,
      "portType": "male_thread",
      "thread": "G 2\"",
      "threadOD": 59.61,
      "bore": 32,
      "motorDia": 84,
      "motorLen": 72,
      "boxW": 44,
      "boxH": 84,
      "boxD": 58,
      "ribbed": false,
      "massKg": 2.6,
      "artNo": "96281496",
      "source": "Grundfos Data Booklet Series 100 (p.25)"
    }
  },
  "grundfos-ups-32-80-180": {
    "id": "grundfos-ups-32-80-180",
    "brend": "Grundfos",
    "seriya": "UPS",
    "model": "UPS 32-80 180",
    "tur": "oddiy",
    "dn": 32,
    "rezba": "G 2\"",
    "lenMm": 180,
    "mass": 4.8,
    "narxUsd": 490,
    "qMax": 8.5,
    "hMax": 8,
    "tezlik": [
      {
        "nom": "I tezlik",
        "p1": 135,
        "egri": [
          [
            0,
            5.8
          ],
          [
            1,
            5.2
          ],
          [
            2,
            4.3
          ],
          [
            3,
            3.1
          ],
          [
            4.5,
            1.3
          ],
          [
            5.5,
            0
          ]
        ]
      },
      {
        "nom": "II tezlik",
        "p1": 200,
        "egri": [
          [
            0,
            7.2
          ],
          [
            1,
            6.8
          ],
          [
            2,
            6
          ],
          [
            3,
            4.9
          ],
          [
            4,
            3.6
          ],
          [
            5.5,
            1.8
          ],
          [
            7,
            0
          ]
        ]
      },
      {
        "nom": "III tezlik",
        "p1": 220,
        "egri": [
          [
            0,
            8
          ],
          [
            1,
            7.7
          ],
          [
            2,
            7.1
          ],
          [
            3,
            6.2
          ],
          [
            4,
            5.2
          ],
          [
            5,
            4
          ],
          [
            6.5,
            2.2
          ],
          [
            8.5,
            0
          ]
        ]
      }
    ],
    "factory": {
      "frame": "ups200",
      "L0": 180,
      "H1": 48,
      "H2": 125,
      "H3": 173,
      "B1": 85,
      "B2": 62,
      "portType": "male_thread",
      "thread": "G 2\"",
      "threadOD": 59.61,
      "bore": 32,
      "motorDia": 100,
      "motorLen": 88,
      "boxW": 52,
      "boxH": 98,
      "boxD": 70,
      "ribbed": true,
      "massKg": 4.6,
      "artNo": "95906472",
      "source": "Grundfos Data Booklet Series 100/200 (p.27)"
    }
  },
  "grundfos-ups-32-100-180": {
    "id": "grundfos-ups-32-100-180",
    "brend": "Grundfos",
    "seriya": "UPS",
    "model": "UPS 32-100 180",
    "tur": "oddiy",
    "dn": 32,
    "rezba": "G 2\"",
    "lenMm": 180,
    "mass": 5.5,
    "narxUsd": 820,
    "qMax": 11,
    "hMax": 10,
    "tezlik": [
      {
        "nom": "I tezlik",
        "p1": 280,
        "egri": [
          [
            0,
            7.5
          ],
          [
            1.5,
            6.7
          ],
          [
            3,
            5.3
          ],
          [
            4.5,
            3.6
          ],
          [
            6,
            1.8
          ],
          [
            7.3,
            0
          ]
        ]
      },
      {
        "nom": "II tezlik",
        "p1": 340,
        "egri": [
          [
            0,
            9
          ],
          [
            1.5,
            8.4
          ],
          [
            3,
            7.3
          ],
          [
            4.5,
            5.8
          ],
          [
            6,
            4.1
          ],
          [
            8,
            1.7
          ],
          [
            9.3,
            0
          ]
        ]
      },
      {
        "nom": "III tezlik",
        "p1": 345,
        "egri": [
          [
            0,
            10
          ],
          [
            1.5,
            9.5
          ],
          [
            3,
            8.7
          ],
          [
            4.5,
            7.5
          ],
          [
            6,
            6
          ],
          [
            8,
            3.7
          ],
          [
            10,
            1.2
          ],
          [
            11,
            0
          ]
        ]
      }
    ],
    "factory": {
      "frame": "ups200",
      "L0": 180,
      "H1": 47,
      "H2": 150,
      "H3": 197,
      "B1": 90,
      "B2": 68,
      "portType": "male_thread",
      "thread": "G 2\"",
      "threadOD": 59.61,
      "bore": 32,
      "motorDia": 112,
      "motorLen": 112,
      "boxW": 56,
      "boxH": 106,
      "boxD": 78,
      "ribbed": true,
      "massKg": 6.4,
      "artNo": "95906500",
      "source": "Grundfos Data Booklet Series 100/200 (p.28)"
    }
  },
  "grundfos-alpha2-25-40-180": {
    "id": "grundfos-alpha2-25-40-180",
    "brend": "Grundfos",
    "seriya": "ALPHA2",
    "model": "ALPHA2 25-40 180",
    "tur": "chastotniy",
    "dn": 25,
    "rezba": "G 1½\"",
    "lenMm": 180,
    "mass": 2.1,
    "narxUsd": 245,
    "p1Min": 3,
    "p1Max": 18,
    "rejim": "AUTOADAPT / PP1–PP2",
    "qMax": 2.4,
    "hMax": 4,
    "egri": [
      [
        0,
        4
      ],
      [
        0.4,
        3.9
      ],
      [
        0.8,
        3.5
      ],
      [
        1.2,
        2.8
      ],
      [
        1.6,
        1.9
      ],
      [
        2,
        0.9
      ],
      [
        2.4,
        0
      ]
    ],
    "factory": {
      "frame": "alpha2",
      "L0": 180,
      "H1": 36,
      "H2": 104,
      "H3": 140,
      "B1": 44,
      "B2": 44,
      "shellB1": 54,
      "shellB2": 54,
      "shellH3": 47,
      "portType": "male_thread",
      "thread": "G 1½\"",
      "threadOD": 47.8,
      "bore": 25,
      "motorDia": 88,
      "massKg": 2,
      "artNo": "99411165",
      "source": "Grundfos ALPHA2 Data Sheet TM05 2364 5011 (p.2)"
    }
  },
  "grundfos-alpha2-25-60-180": {
    "id": "grundfos-alpha2-25-60-180",
    "brend": "Grundfos",
    "seriya": "ALPHA2",
    "model": "ALPHA2 25-60 180",
    "tur": "chastotniy",
    "dn": 25,
    "rezba": "G 1½\"",
    "lenMm": 180,
    "mass": 2.1,
    "narxUsd": 260,
    "p1Min": 3,
    "p1Max": 34,
    "rejim": "AUTOADAPT / PP2–PP3",
    "qMax": 2.8,
    "hMax": 6,
    "egri": [
      [
        0,
        6
      ],
      [
        0.5,
        5.8
      ],
      [
        1,
        5.2
      ],
      [
        1.5,
        4.2
      ],
      [
        2,
        2.8
      ],
      [
        2.5,
        1.2
      ],
      [
        2.8,
        0
      ]
    ],
    "factory": {
      "frame": "alpha2",
      "L0": 180,
      "H1": 36,
      "H2": 104,
      "H3": 140,
      "B1": 44,
      "B2": 44,
      "shellB1": 54,
      "shellB2": 54,
      "shellH3": 47,
      "portType": "male_thread",
      "thread": "G 1½\"",
      "threadOD": 47.8,
      "bore": 25,
      "motorDia": 88,
      "massKg": 2,
      "artNo": "99411167",
      "source": "Grundfos ALPHA2 Data Sheet TM05 2364 5011 (p.2)"
    }
  },
  "grundfos-alpha2-25-80-180": {
    "id": "grundfos-alpha2-25-80-180",
    "brend": "Grundfos",
    "seriya": "ALPHA2",
    "model": "ALPHA2 25-80 180",
    "tur": "chastotniy",
    "dn": 25,
    "rezba": "G 1½\"",
    "lenMm": 180,
    "mass": 2.2,
    "narxUsd": 280,
    "p1Min": 3,
    "p1Max": 50,
    "rejim": "AUTOADAPT / PP3 / CP3",
    "qMax": 3.8,
    "hMax": 8,
    "egri": [
      [
        0,
        8
      ],
      [
        0.5,
        7.8
      ],
      [
        1,
        7.2
      ],
      [
        1.5,
        6.3
      ],
      [
        2,
        5
      ],
      [
        2.5,
        3.6
      ],
      [
        3,
        2.1
      ],
      [
        3.8,
        0
      ]
    ],
    "factory": {
      "frame": "alpha2",
      "L0": 180,
      "H1": 36,
      "H2": 104,
      "H3": 140,
      "B1": 44,
      "B2": 44,
      "shellB1": 54,
      "shellB2": 54,
      "shellH3": 47,
      "portType": "male_thread",
      "thread": "G 1½\"",
      "threadOD": 47.8,
      "bore": 25,
      "motorDia": 88,
      "massKg": 2,
      "artNo": "99411170",
      "source": "Grundfos ALPHA2 Data Sheet TM05 2364 5011 (p.2)"
    }
  },
  "grundfos-alpha2-32-60-180": {
    "id": "grundfos-alpha2-32-60-180",
    "brend": "Grundfos",
    "seriya": "ALPHA2",
    "model": "ALPHA2 32-60 180",
    "tur": "chastotniy",
    "dn": 32,
    "rezba": "G 2\"",
    "lenMm": 180,
    "mass": 2.3,
    "narxUsd": 315,
    "p1Min": 4,
    "p1Max": 34,
    "rejim": "AUTOADAPT / PP2–PP3",
    "qMax": 3,
    "hMax": 6,
    "egri": [
      [
        0,
        6
      ],
      [
        0.5,
        5.8
      ],
      [
        1,
        5.3
      ],
      [
        1.5,
        4.4
      ],
      [
        2,
        3.1
      ],
      [
        2.5,
        1.6
      ],
      [
        3,
        0
      ]
    ],
    "factory": {
      "frame": "alpha2",
      "L0": 180,
      "H1": 36,
      "H2": 104,
      "H3": 140,
      "B1": 44,
      "B2": 44,
      "shellB1": 54,
      "shellB2": 54,
      "shellH3": 47,
      "portType": "male_thread",
      "thread": "G 2\"",
      "threadOD": 59.61,
      "bore": 32,
      "motorDia": 88,
      "massKg": 2.1,
      "artNo": "99411176",
      "source": "Grundfos ALPHA2 Data Sheet TM05 2364 5011 (p.20)"
    }
  },
  "grundfos-alpha2-32-80-180": {
    "id": "grundfos-alpha2-32-80-180",
    "brend": "Grundfos",
    "seriya": "ALPHA2",
    "model": "ALPHA2 32-80 180",
    "tur": "chastotniy",
    "dn": 32,
    "rezba": "G 2\"",
    "lenMm": 180,
    "mass": 2.4,
    "narxUsd": 300,
    "p1Min": 3,
    "p1Max": 50,
    "rejim": "AUTOADAPT / PP3 / CP3",
    "qMax": 4,
    "hMax": 8,
    "egri": [
      [
        0,
        8
      ],
      [
        0.5,
        7.8
      ],
      [
        1,
        7.3
      ],
      [
        1.5,
        6.5
      ],
      [
        2,
        5.4
      ],
      [
        2.5,
        4.1
      ],
      [
        3,
        2.7
      ],
      [
        3.5,
        1.3
      ],
      [
        4,
        0
      ]
    ],
    "factory": {
      "frame": "alpha2",
      "L0": 180,
      "H1": 36,
      "H2": 104,
      "H3": 140,
      "B1": 44,
      "B2": 44,
      "shellB1": 54,
      "shellB2": 54,
      "shellH3": 47,
      "portType": "male_thread",
      "thread": "G 2\"",
      "threadOD": 59.61,
      "bore": 32,
      "motorDia": 88,
      "massKg": 2.1,
      "artNo": "99411180",
      "source": "Grundfos ALPHA2 Data Sheet TM05 2364 5011 (p.20)"
    }
  },
  "grundfos-magna1-32-100": {
    "id": "grundfos-magna1-32-100",
    "brend": "Grundfos",
    "seriya": "MAGNA1",
    "model": "MAGNA1 32-100 180",
    "tur": "chastotniy",
    "dn": 32,
    "rezba": "G 2\"",
    "lenMm": 180,
    "mass": 4.8,
    "narxUsd": 820,
    "p1Min": 8,
    "p1Max": 175,
    "rejim": "Δp-v / PP–CP",
    "qMax": 13.5,
    "hMax": 10,
    "egri": [
      [
        0,
        10
      ],
      [
        2,
        9.7
      ],
      [
        4,
        9
      ],
      [
        6,
        7.8
      ],
      [
        8,
        6.3
      ],
      [
        10,
        4.4
      ],
      [
        12,
        2.1
      ],
      [
        13.5,
        0
      ]
    ],
    "factory": {
      "frame": "magna1_t",
      "L0": 180,
      "H1": 54,
      "H2": 142,
      "H3": 196,
      "B1": 69,
      "B2": 111,
      "L5": 158,
      "boxDrop": 58,
      "portType": "male_thread",
      "thread": "G 2\"",
      "threadOD": 59.61,
      "bore": 32,
      "massKg": 4.4,
      "artNo": "99221235",
      "source": "Grundfos MAGNA1 Brochure (p.23)"
    }
  },
  "grundfos-magna1-40-120": {
    "id": "grundfos-magna1-40-120",
    "brend": "Grundfos",
    "seriya": "MAGNA1",
    "model": "MAGNA1 40-120 F",
    "tur": "chastotniy",
    "dn": 40,
    "rezba": "DN40 (flanets)",
    "lenMm": 220,
    "mass": 15.8,
    "narxUsd": 1320,
    "p1Min": 9,
    "p1Max": 330,
    "rejim": "Δp-v / PP–CP",
    "qMax": 25,
    "hMax": 12,
    "egri": [
      [
        0,
        12
      ],
      [
        4,
        11.6
      ],
      [
        8,
        10.7
      ],
      [
        12,
        9.4
      ],
      [
        16,
        7.7
      ],
      [
        20,
        5.4
      ],
      [
        23,
        2.6
      ],
      [
        25,
        0
      ]
    ],
    "factory": {
      "frame": "magna1_f",
      "L0": 250,
      "H1": 65,
        "H2": 304,
        "H3": 369,
      "B1": 84,
      "B2": 164,
      "voluteB1": 73,
      "L5": 204,
      "boxDrop": 84,
      "H4": 83,
      "portType": "flange",
      "flangeDN": 40,
      "flangeOD": 150,
      "raisedFaceD": 84,
      "boltCircle": "100/110",
      "boltHoles": 4,
      "boltSlot": [
        14,
        19
      ],
      "flangeThick": 18,
      "bore": 40,
      "flatBottomH1": 65,
      "massKg": 16.2,
      "radBazaLenNote": "RAD_NASOS_BAZA da 220 ko`rsatilgan, rasmiy pasportda 250 mm",
      "artNo": "99221274",
      "source": "Grundfos MAGNA1 Brochure (p.24)"
    }
  },
  "wilo-star-rs-25-4": {
    "id": "wilo-star-rs-25-4",
    "brend": "Wilo",
    "seriya": "Star-RS",
    "model": "Star-RS 25/4",
    "tur": "oddiy",
    "dn": 25,
    "rezba": "G 1½\" (Rp 1)",
    "lenMm": 180,
    "mass": 2.4,
    "narxUsd": 105,
    "qMax": 3,
    "hMax": 4,
    "tezlik": [
      {
        "nom": "1-tezlik",
        "p1": 28,
        "egri": [
          [
            0,
            2.2
          ],
          [
            0.5,
            2
          ],
          [
            1,
            1.6
          ],
          [
            1.5,
            1
          ],
          [
            1.9,
            0
          ]
        ]
      },
      {
        "nom": "2-tezlik",
        "p1": 38,
        "egri": [
          [
            0,
            3.1
          ],
          [
            0.5,
            2.9
          ],
          [
            1,
            2.5
          ],
          [
            1.5,
            1.9
          ],
          [
            2,
            1.2
          ],
          [
            2.4,
            0
          ]
        ]
      },
      {
        "nom": "3-tezlik",
        "p1": 48,
        "egri": [
          [
            0,
            4
          ],
          [
            0.5,
            3.8
          ],
          [
            1,
            3.4
          ],
          [
            1.5,
            2.8
          ],
          [
            2,
            2
          ],
          [
            2.5,
            1.1
          ],
          [
            3,
            0
          ]
        ]
      }
    ],
    "factory": {
      "frame": "starrs_s",
      "L0": 180,
      "H1": 34,
      "H2": 96,
      "H3": 130,
      "B1": 46.75,
      "B2": 58,
      "totalW": 104.75,
      "topZ": 73,
      "motorFront": 78,
      "voluteW": 93.5,
      "portType": "male_thread",
      "thread": "G 1½\"",
      "threadOD": 47.8,
      "bore": 25,
      "massKg": 2.5,
      "artNo": "4032954",
      "source": "Wilo Star-RS Datasheet (p.10)"
    }
  },
  "wilo-star-rs-25-6": {
    "id": "wilo-star-rs-25-6",
    "brend": "Wilo",
    "seriya": "Star-RS",
    "model": "Star-RS 25/6",
    "tur": "oddiy",
    "dn": 25,
    "rezba": "G 1½\" (Rp 1)",
    "lenMm": 180,
    "mass": 2.5,
    "narxUsd": 120,
    "qMax": 3.8,
    "hMax": 6,
    "tezlik": [
      {
        "nom": "1-tezlik",
        "p1": 43,
        "egri": [
          [
            0,
            3.7
          ],
          [
            0.5,
            3.3
          ],
          [
            1,
            2.6
          ],
          [
            1.5,
            1.8
          ],
          [
            2,
            0.9
          ],
          [
            2.4,
            0
          ]
        ]
      },
      {
        "nom": "2-tezlik",
        "p1": 61,
        "egri": [
          [
            0,
            5.1
          ],
          [
            0.5,
            4.7
          ],
          [
            1,
            4.1
          ],
          [
            1.5,
            3.3
          ],
          [
            2,
            2.4
          ],
          [
            2.5,
            1.4
          ],
          [
            3.1,
            0
          ]
        ]
      },
      {
        "nom": "3-tezlik",
        "p1": 84,
        "egri": [
          [
            0,
            6
          ],
          [
            0.5,
            5.7
          ],
          [
            1,
            5.2
          ],
          [
            1.5,
            4.5
          ],
          [
            2,
            3.7
          ],
          [
            2.5,
            2.7
          ],
          [
            3,
            1.6
          ],
          [
            3.8,
            0
          ]
        ]
      }
    ],
    "factory": {
      "frame": "starrs_s",
      "L0": 180,
      "H1": 33,
      "H2": 96,
      "H3": 129,
      "B1": 46.75,
      "B2": 58,
      "totalW": 104.75,
      "topZ": 76,
      "motorFront": 78,
      "voluteW": 93.5,
      "portType": "male_thread",
      "thread": "G 1½\"",
      "threadOD": 47.8,
      "bore": 25,
      "massKg": 2.7,
      "artNo": "4032956",
      "source": "Wilo Star-RS Datasheet (p.14)"
    }
  },
  "wilo-star-rs-25-7": {
    "id": "wilo-star-rs-25-7",
    "brend": "Wilo",
    "seriya": "Star-RS",
    "model": "Star-RS 25/7",
    "tur": "oddiy",
    "dn": 25,
    "rezba": "G 1½\" (Rp 1)",
    "lenMm": 180,
    "mass": 3.1,
    "narxUsd": 175,
    "qMax": 4.8,
    "hMax": 7,
    "tezlik": [
      {
        "nom": "1-tezlik",
        "p1": 62,
        "egri": [
          [
            0,
            4.6
          ],
          [
            1,
            3.8
          ],
          [
            2,
            2.5
          ],
          [
            3,
            1
          ],
          [
            3.5,
            0
          ]
        ]
      },
      {
        "nom": "2-tezlik",
        "p1": 92,
        "egri": [
          [
            0,
            6
          ],
          [
            1,
            5.3
          ],
          [
            2,
            4.1
          ],
          [
            3,
            2.5
          ],
          [
            4,
            0.7
          ],
          [
            4.3,
            0
          ]
        ]
      },
      {
        "nom": "3-tezlik",
        "p1": 132,
        "egri": [
          [
            0,
            7
          ],
          [
            0.5,
            6.7
          ],
          [
            1,
            6.3
          ],
          [
            2,
            5.2
          ],
          [
            3,
            3.8
          ],
          [
            4,
            2
          ],
          [
            4.8,
            0
          ]
        ]
      }
    ],
    "factory": {
      "frame": "starrs_m",
      "L0": 180,
      "H1": 32,
      "H2": 109,
      "H3": 141,
      "B1": 47,
      "B2": 54,
      "totalW": 101,
      "topZ": 79,
      "motorFront": 91,
      "voluteW": 93.5,
      "portType": "male_thread",
      "thread": "G 1½\"",
      "threadOD": 47.8,
      "bore": 25,
      "massKg": 2.92,
      "artNo": "4037310",
      "source": "Wilo Star-RS Datasheet (p.18)"
    }
  },
  "wilo-star-rs-25-8": {
    "id": "wilo-star-rs-25-8",
    "brend": "Wilo",
    "seriya": "Star-RS",
    "model": "Star-RS 25/8",
    "tur": "oddiy",
    "dn": 25,
    "rezba": "G 1½\" (Rp 1)",
    "lenMm": 180,
    "mass": 3.6,
    "narxUsd": 265,
    "qMax": 5.8,
    "hMax": 8,
    "tezlik": [
      {
        "nom": "1-tezlik",
        "p1": 81,
        "egri": [
          [
            0,
            5.4
          ],
          [
            1,
            4.7
          ],
          [
            2,
            3.6
          ],
          [
            3,
            2.1
          ],
          [
            4,
            0.4
          ],
          [
            4.2,
            0
          ]
        ]
      },
      {
        "nom": "2-tezlik",
        "p1": 113,
        "egri": [
          [
            0,
            6.9
          ],
          [
            1,
            6.3
          ],
          [
            2,
            5.3
          ],
          [
            3,
            4
          ],
          [
            4,
            2.4
          ],
          [
            4.9,
            0
          ]
        ]
      },
      {
        "nom": "3-tezlik",
        "p1": 151,
        "egri": [
          [
            0,
            8
          ],
          [
            1,
            7.5
          ],
          [
            2,
            6.6
          ],
          [
            3,
            5.4
          ],
          [
            4,
            3.9
          ],
          [
            5,
            1.9
          ],
          [
            5.8,
            0
          ]
        ]
      }
    ],
    "factory": {
      "frame": "starrs_l",
      "L0": 180,
      "H1": 33,
      "H2": 119,
      "H3": 152,
      "B1": 58,
      "B2": 58,
      "totalW": 116,
      "topZ": 79,
      "motorFront": 88,
      "voluteW": 93.5,
      "portType": "male_thread",
      "thread": "G 1½\"",
      "threadOD": 47.8,
      "bore": 25,
      "massKg": 3.6,
      "artNo": "4094258",
      "source": "Wilo Star-RS Datasheet (p.19)"
    }
  },
  "wilo-star-rs-30-6": {
    "id": "wilo-star-rs-30-6",
    "brend": "Wilo",
    "seriya": "Star-RS",
    "model": "Star-RS 30/6",
    "tur": "oddiy",
    "dn": 32,
    "rezba": "G 2\" (Rp 1¼)",
    "lenMm": 180,
    "mass": 2.7,
    "narxUsd": 160,
    "qMax": 4,
    "hMax": 6,
    "tezlik": [
      {
        "nom": "1-tezlik",
        "p1": 43,
        "egri": [
          [
            0,
            3.7
          ],
          [
            0.5,
            3.3
          ],
          [
            1,
            2.7
          ],
          [
            1.5,
            1.9
          ],
          [
            2,
            1
          ],
          [
            2.5,
            0
          ]
        ]
      },
      {
        "nom": "2-tezlik",
        "p1": 61,
        "egri": [
          [
            0,
            5.1
          ],
          [
            0.5,
            4.8
          ],
          [
            1,
            4.2
          ],
          [
            1.5,
            3.5
          ],
          [
            2,
            2.6
          ],
          [
            2.5,
            1.6
          ],
          [
            3.2,
            0
          ]
        ]
      },
      {
        "nom": "3-tezlik",
        "p1": 84,
        "egri": [
          [
            0,
            6
          ],
          [
            0.5,
            5.8
          ],
          [
            1,
            5.3
          ],
          [
            1.5,
            4.7
          ],
          [
            2,
            3.9
          ],
          [
            2.5,
            3
          ],
          [
            3,
            2
          ],
          [
            4,
            0
          ]
        ]
      }
    ],
    "factory": {
      "frame": "starrs_s",
      "L0": 180,
      "H1": 33,
      "H2": 96,
      "H3": 129,
      "B1": 46.75,
      "B2": 58,
      "totalW": 104.75,
      "topZ": 76,
      "motorFront": 78,
      "voluteW": 93.5,
      "portType": "male_thread",
      "thread": "G 2\"",
      "threadOD": 59.61,
      "bore": 32,
      "massKg": 2.82,
      "artNo": "4033770",
      "source": "Wilo Star-RS Datasheet (p.23)"
    }
  },
  "wilo-star-rs-30-8": {
    "id": "wilo-star-rs-30-8",
    "brend": "Wilo",
    "seriya": "Star-RS",
    "model": "Star-RS 30/8",
    "tur": "oddiy",
    "dn": 32,
    "rezba": "G 2\" (Rp 1¼)",
    "lenMm": 180,
    "mass": 3.8,
    "narxUsd": 310,
    "qMax": 6,
    "hMax": 8,
    "tezlik": [
      {
        "nom": "1-tezlik",
        "p1": 81,
        "egri": [
          [
            0,
            5.4
          ],
          [
            1,
            4.8
          ],
          [
            2,
            3.7
          ],
          [
            3,
            2.3
          ],
          [
            4.3,
            0
          ]
        ]
      },
      {
        "nom": "2-tezlik",
        "p1": 113,
        "egri": [
          [
            0,
            6.9
          ],
          [
            1,
            6.4
          ],
          [
            2,
            5.5
          ],
          [
            3,
            4.3
          ],
          [
            4,
            2.7
          ],
          [
            5.1,
            0
          ]
        ]
      },
      {
        "nom": "3-tezlik",
        "p1": 151,
        "egri": [
          [
            0,
            8
          ],
          [
            1,
            7.6
          ],
          [
            2,
            6.8
          ],
          [
            3,
            5.7
          ],
          [
            4,
            4.3
          ],
          [
            5,
            2.4
          ],
          [
            6,
            0
          ]
        ]
      }
    ],
    "factory": {
      "frame": "starrs_l",
      "L0": 180,
      "H1": 33,
      "H2": 119,
      "H3": 152,
      "B1": 58,
      "B2": 58,
      "totalW": 116,
      "topZ": 79,
      "motorFront": 88,
      "voluteW": 93.5,
      "portType": "male_thread",
      "thread": "G 2\"",
      "threadOD": 59.61,
      "bore": 32,
      "massKg": 3.74,
      "artNo": "4094375",
      "source": "Wilo Star-RS Datasheet (p.25)"
    }
  },
  "wilo-yonos-pico-25-1-4": {
    "id": "wilo-yonos-pico-25-1-4",
    "brend": "Wilo",
    "seriya": "Yonos PICO",
    "model": "Yonos PICO 25/1-4",
    "tur": "chastotniy",
    "dn": 25,
    "rezba": "G 1½\" (Rp 1)",
    "lenMm": 180,
    "mass": 2,
    "narxUsd": 180,
    "p1Min": 4,
    "p1Max": 20,
    "rejim": "Δp-v (avto bosim)",
    "qMax": 2.7,
    "hMax": 4,
    "egri": [
      [
        0,
        4
      ],
      [
        0.5,
        3.8
      ],
      [
        1,
        3.3
      ],
      [
        1.5,
        2.5
      ],
      [
        2,
        1.5
      ],
      [
        2.5,
        0.5
      ],
      [
        2.7,
        0
      ]
    ],
    "factory": {
      "frame": "yonospico",
      "L0": 180,
      "H1": 34,
      "H2": 126,
      "H3": 160,
      "B1": 40.5,
      "B2": 40.5,
      "totalW": 81,
      "topZ": 58,
      "motorFront": 106,
      "portType": "male_thread",
      "thread": "G 1½\"",
      "threadOD": 47.8,
      "bore": 25,
      "massKg": 2.15,
      "artNo": "4164021",
      "source": "Wilo Yonos PICO Datasheet (p.11)"
    }
  },
  "wilo-yonos-pico-25-1-6": {
    "id": "wilo-yonos-pico-25-1-6",
    "brend": "Wilo",
    "seriya": "Yonos PICO",
    "model": "Yonos PICO 25/1-6",
    "tur": "chastotniy",
    "dn": 25,
    "rezba": "G 1½\" (Rp 1)",
    "lenMm": 180,
    "mass": 2,
    "narxUsd": 205,
    "p1Min": 4,
    "p1Max": 40,
    "rejim": "Δp-v (avto bosim)",
    "qMax": 3.6,
    "hMax": 6,
    "egri": [
      [
        0,
        6
      ],
      [
        0.5,
        5.8
      ],
      [
        1,
        5.4
      ],
      [
        1.5,
        4.6
      ],
      [
        2,
        3.6
      ],
      [
        2.5,
        2.4
      ],
      [
        3,
        1.2
      ],
      [
        3.6,
        0
      ]
    ],
    "factory": {
      "frame": "yonospico",
      "L0": 180,
      "H1": 34,
      "H2": 126,
      "H3": 160,
      "B1": 40.5,
      "B2": 40.5,
      "totalW": 81,
      "topZ": 58,
      "motorFront": 106,
      "portType": "male_thread",
      "thread": "G 1½\"",
      "threadOD": 47.8,
      "bore": 25,
      "massKg": 2.15,
      "artNo": "4164022",
      "source": "Wilo Yonos PICO Datasheet (p.13)"
    }
  },
  "wilo-yonos-pico-25-1-8": {
    "id": "wilo-yonos-pico-25-1-8",
    "brend": "Wilo",
    "seriya": "Yonos PICO",
    "model": "Yonos PICO 25/1-8",
    "tur": "chastotniy",
    "dn": 25,
    "rezba": "G 1½\" (Rp 1)",
    "lenMm": 180,
    "mass": 2.1,
    "narxUsd": 255,
    "p1Min": 4,
    "p1Max": 75,
    "rejim": "Δp-v (avto bosim)",
    "qMax": 4.4,
    "hMax": 7.6,
    "egri": [
      [
        0,
        7.6
      ],
      [
        0.5,
        7.5
      ],
      [
        1,
        7.2
      ],
      [
        1.5,
        6.6
      ],
      [
        2,
        5.6
      ],
      [
        2.5,
        4.3
      ],
      [
        3,
        3
      ],
      [
        3.5,
        1.8
      ],
      [
        4,
        0.8
      ],
      [
        4.4,
        0
      ]
    ],
    "factory": {
      "frame": "yonospico_n",
      "L0": 180,
      "H1": 33,
      "H2": 106,
      "H3": 139,
      "B1": 56,
      "B2": 45,
      "totalW": 101,
      "topZ": 73,
      "motorFront": 88,
      "portType": "male_thread",
      "thread": "G 1½\"",
      "threadOD": 47.8,
      "bore": 25,
      "massKg": 2,
      "artNo": "4215517",
      "source": "Wilo Yonos PICO 25/1-8 Datasheet (p.4)"
    }
  },
  "wilo-yonos-pico-30-1-6": {
    "id": "wilo-yonos-pico-30-1-6",
    "brend": "Wilo",
    "seriya": "Yonos PICO",
    "model": "Yonos PICO 30/1-6",
    "tur": "chastotniy",
    "dn": 32,
    "rezba": "G 2\" (Rp 1¼)",
    "lenMm": 180,
    "mass": 2.1,
    "narxUsd": 225,
    "p1Min": 4,
    "p1Max": 40,
    "rejim": "Δp-v (avto bosim)",
    "qMax": 3.6,
    "hMax": 6,
    "egri": [
      [
        0,
        6
      ],
      [
        0.5,
        5.8
      ],
      [
        1,
        5.4
      ],
      [
        1.5,
        4.6
      ],
      [
        2,
        3.6
      ],
      [
        2.5,
        2.4
      ],
      [
        3,
        1.2
      ],
      [
        3.6,
        0
      ]
    ],
    "factory": {
      "frame": "yonospico",
      "L0": 180,
      "H1": 34,
      "H2": 126,
      "H3": 160,
      "B1": 40.5,
      "B2": 40.5,
      "totalW": 81,
      "topZ": 58,
      "motorFront": 106,
      "portType": "male_thread",
      "thread": "G 2\"",
      "threadOD": 59.61,
      "bore": 32,
      "massKg": 2.15,
      "artNo": "4164024",
      "source": "Wilo Yonos PICO Datasheet (p.17)"
    }
  },
  "wilo-yonos-pico-30-1-8": {
    "id": "wilo-yonos-pico-30-1-8",
    "brend": "Wilo",
    "seriya": "Yonos PICO",
    "model": "Yonos PICO 30/1-8",
    "tur": "chastotniy",
    "dn": 32,
    "rezba": "G 2\" (Rp 1¼)",
    "lenMm": 180,
    "mass": 2.2,
    "narxUsd": 275,
    "p1Min": 4,
    "p1Max": 75,
    "rejim": "Δp-v (avto bosim)",
    "qMax": 4.4,
    "hMax": 7.6,
    "egri": [
      [
        0,
        7.6
      ],
      [
        0.5,
        7.5
      ],
      [
        1,
        7.2
      ],
      [
        1.5,
        6.6
      ],
      [
        2,
        5.6
      ],
      [
        2.5,
        4.3
      ],
      [
        3,
        3
      ],
      [
        3.5,
        1.8
      ],
      [
        4,
        0.8
      ],
      [
        4.4,
        0
      ]
    ],
    "factory": {
      "frame": "yonospico_n",
      "L0": 180,
      "H1": 33,
      "H2": 106,
      "H3": 139,
      "B1": 56,
      "B2": 45,
      "totalW": 101,
      "topZ": 73,
      "motorFront": 88,
      "portType": "male_thread",
      "thread": "G 2\"",
      "threadOD": 59.61,
      "bore": 32,
      "massKg": 2,
      "artNo": "4215521",
      "source": "Wilo Yonos PICO 30/1-8 Datasheet"
    }
  },
  "wilo-yonos-maxo-30-05-10": {
    "id": "wilo-yonos-maxo-30-05-10",
    "brend": "Wilo",
    "seriya": "Yonos MAXO",
    "model": "Yonos MAXO 30/0,5-10",
    "tur": "chastotniy",
    "dn": 32,
    "rezba": "G 2\" (Rp 1¼)",
    "lenMm": 180,
    "mass": 4.9,
    "narxUsd": 780,
    "p1Min": 5,
    "p1Max": 190,
    "rejim": "Δp-v / Δp-c",
    "qMax": 9.5,
    "hMax": 10.9,
    "egri": [
      [
        0,
        10.9
      ],
      [
        1.5,
        10.7
      ],
      [
        3,
        10.2
      ],
      [
        4.5,
        9.2
      ],
      [
        6,
        7.6
      ],
      [
        7.5,
        5.1
      ],
      [
        9,
        1.6
      ],
      [
        9.5,
        0
      ]
    ],
    "factory": {
      "frame": "yonosmaxo_t",
      "L0": 180,
      "H1": 47,
      "H2": 198,
      "H3": 245,
      "B1": 64,
      "B2": 64,
      "totalW": 128,
      "boxTopZ": 98,
      "boxBotZ": 135,
      "portType": "male_thread",
      "thread": "G 2\"",
      "threadOD": 59.61,
      "bore": 32,
      "massKg": 4.6,
      "artNo": "2120643",
      "source": "Wilo Yonos MAXO Datasheet"
    }
  },
  "wilo-yonos-maxo-30-05-12": {
    "id": "wilo-yonos-maxo-30-05-12",
    "brend": "Wilo",
    "seriya": "Yonos MAXO",
    "model": "Yonos MAXO 30/0,5-12",
    "tur": "chastotniy",
    "dn": 32,
    "rezba": "G 2\" (Rp 1¼)",
    "lenMm": 180,
    "mass": 5.3,
    "narxUsd": 940,
    "p1Min": 10,
    "p1Max": 305,
    "rejim": "Δp-v / Δp-c",
    "qMax": 11.5,
    "hMax": 12.1,
    "egri": [
      [
        0,
        12.1
      ],
      [
        2,
        11.8
      ],
      [
        4,
        11.2
      ],
      [
        6,
        9.8
      ],
      [
        8,
        7.2
      ],
      [
        10,
        3.4
      ],
      [
        11.5,
        0
      ]
    ],
    "factory": {
      "frame": "yonosmaxo_t",
      "L0": 180,
      "H1": 47,
      "H2": 245,
      "H3": 292,
      "B1": 64,
      "B2": 64,
      "totalW": 128,
      "boxTopZ": 98,
      "boxBotZ": 135,
      "portType": "male_thread",
      "thread": "G 2\"",
      "threadOD": 59.61,
      "bore": 32,
      "massKg": 5.4,
      "artNo": "2120644",
      "source": "Wilo Yonos MAXO 30/0,5-12 Datasheet (p.1)"
    }
  },
  "wilo-yonos-maxo-40-05-12": {
    "id": "wilo-yonos-maxo-40-05-12",
    "brend": "Wilo",
    "seriya": "Yonos MAXO",
    "model": "Yonos MAXO 40/0,5-12",
    "tur": "chastotniy",
    "dn": 40,
    "rezba": "DN40 (flanets)",
    "lenMm": 250,
    "mass": 15,
    "narxUsd": 1180,
    "p1Min": 15,
    "p1Max": 550,
    "rejim": "Δp-v / Δp-c",
    "qMax": 24.8,
    "hMax": 12.6,
    "egri": [
      [
        0,
        12.6
      ],
      [
        4,
        12.3
      ],
      [
        8,
        11.6
      ],
      [
        12,
        10.4
      ],
      [
        16,
        8.3
      ],
      [
        20,
        5.2
      ],
      [
        23,
        2.1
      ],
      [
        24.8,
        0
      ]
    ],
    "factory": {
      "frame": "yonosmaxo_f",
      "L0": 250,
      "H1": 64,
        "H2": 315,
        "H3": 379,
      "B1": 75,
      "B2": 75,
      "boxB1": 71,
      "boxB2": 71,
      "totalW": 150,
      "boxTopZ": 109,
      "boxBotZ": 152,
      "portType": "flange",
      "flangeDN": 40,
      "flangeOD": 150,
      "raisedFaceD": 84,
      "boltCircle": "100/110",
      "boltHoles": 4,
      "boltSlot": [
        14,
        19
      ],
      "flangeThick": 18,
      "bore": 40,
      "flatBottomH1": 64,
      "massKg": 13,
      "artNo": "2120647",
      "source": "Wilo Yonos MAXO 40/0,5-12 Datasheet (p.1)"
    }
  }
});
  const PUMP_IDS = Object.freeze(["grundfos-ups-25-40-180","grundfos-ups-25-60-180","grundfos-ups-25-80-180","grundfos-ups-32-60-180","grundfos-ups-32-80-180","grundfos-ups-32-100-180","grundfos-alpha2-25-40-180","grundfos-alpha2-25-60-180","grundfos-alpha2-25-80-180","grundfos-alpha2-32-60-180","grundfos-alpha2-32-80-180","grundfos-magna1-32-100","grundfos-magna1-40-120","wilo-star-rs-25-4","wilo-star-rs-25-6","wilo-star-rs-25-7","wilo-star-rs-25-8","wilo-star-rs-30-6","wilo-star-rs-30-8","wilo-yonos-pico-25-1-4","wilo-yonos-pico-25-1-6","wilo-yonos-pico-25-1-8","wilo-yonos-pico-30-1-6","wilo-yonos-pico-30-1-8","wilo-yonos-maxo-30-05-10","wilo-yonos-maxo-30-05-12","wilo-yonos-maxo-40-05-12"]);
  const SERIES_LIST = Object.freeze([
    { key: 'UPS',        brend: 'Grundfos', title: 'Grundfos UPS',      desc: '3-tezlikli cho\'yan ulitkali klassik nasoslar (Series 100 & 200)' },
    { key: 'ALPHA2',     brend: 'Grundfos', title: 'Grundfos ALPHA2',   desc: 'ECM chastotniy AUTOADAPT + W/m³/h LED displey' },
    { key: 'MAGNA1',     brend: 'Grundfos', title: 'Grundfos MAGNA1',   desc: 'Katta tijorat/qozonxona ECM nasoslari (rezba & DN40 flanets)' },
    { key: 'Star-RS',    brend: 'Wilo',     title: 'Wilo Star-RS',      desc: '3-tezlikli yashil klassik nasoslar (8-qirra stator + PG11)' },
    { key: 'Yonos PICO', brend: 'Wilo',     title: 'Wilo Yonos PICO',   desc: 'ECM Yashil tugma + LED displey + Wilo-Connector' },
    { key: 'Yonos MAXO', brend: 'Wilo',     title: 'Wilo Yonos MAXO',   desc: 'Katta qozonxona ECM nasoslari (G 2" & DN40 PN6/PN10 flanets)' }
  ]);

  function clamp(v, mn, mx) {
    return Math.max(mn, Math.min(mx, v));
  }

  function getSpec(id) {
    const p = PUMP_SPECS[id] || PUMP_SPECS[PUMP_IDS[0]];
    const f = p.factory;
    return Object.assign({}, p, {
      L0_mm: f.L0,
      H1_mm: f.H1,
      H2_mm: f.H2,
      H3_mm: f.H3,
      B1_mm: f.B1,
      B2_mm: f.B2,
      L_m: f.L0 / 1000,
      portType: f.portType
    });
  }

  // ---------------------------------------------------------------------------
  // Q-H EGRI CHIZIQ HISOBI (RAD_NASOS_BAZA bilan 1:1 mos)
  // ---------------------------------------------------------------------------
  function evalCurveY(pts, x) {
    if (!pts || !pts.length || !(x >= 0)) return 0;
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      const q0 = pts[i - 1][0], h0 = pts[i - 1][1];
      const q1 = pts[i][0], h1 = pts[i][1];
      if (x <= q1 + 1e-9) {
        const dq = q1 - q0;
        if (!(dq > 0)) return h1;
        const t = clamp((x - q0) / dq, 0, 1);
        return Math.max(0, h0 + (h1 - h0) * t);
      }
    }
    return 0;
  }

  function evalPumpPoint(spec, Qm3h, modeOrSpeed) {
    const p = PUMP_SPECS[spec.id || spec] || spec;
    const Q = Math.max(0, Number(Qm3h) || 0);
    if (p.tur === 'oddiy' && p.tezlik && p.tezlik.length) {
      const idx = clamp(Math.round(Number(modeOrSpeed) || 3) - 1, 0, p.tezlik.length - 1);
      const tz = p.tezlik[idx];
      return {
        H: Math.round(evalCurveY(tz.egri, Q) * 100) / 100,
        P1: tz.p1,
        label: tz.nom,
        speedIdx: idx + 1
      };
    }
    const hMax = evalCurveY(p.egri, Q);
    const scale = clamp(Number(modeOrSpeed) || 1.0, 0.25, 1.0);
    const H = Math.round(hMax * scale * 100) / 100;
    const qR = Q / Math.max(0.1, p.qMax || 1);
    const load = clamp(qR * scale * 1.1, 0.08, 1.0);
    const p1 = Math.round((p.p1Min || 4) + ((p.p1Max || 50) - (p.p1Min || 4)) * load);
    return {
      H: H,
      P1: p1,
      label: p.rejim || 'ECM',
      scale: scale
    };
  }

  // ---------------------------------------------------------------------------
  // QUM-DONADOR VA OEM PBR MATERIALLAR
  // ---------------------------------------------------------------------------
  let _sharedSandTex = null;

  function setTexSRGB(THREE, tex) {
    if (!tex) return tex;
    if (THREE.sRGBEncoding && 'encoding' in tex) tex.encoding = THREE.sRGBEncoding;
    else if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeCanvasTexture(THREE, width, height, drawFn, repeat) {
    if (typeof document === 'undefined' || !THREE || !THREE.CanvasTexture) return null;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      drawFn(ctx, width, height);
      const tex = new THREE.CanvasTexture(canvas);
      if (repeat) {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeat[0], repeat[1]);
      } else {
        setTexSRGB(THREE, tex);
      }
      tex.needsUpdate = true;
      return tex;
    } catch (_) {
      return null;
    }
  }

  function getSandblastedMaps(THREE) {
    if (_sharedSandTex) return _sharedSandTex;
    if (typeof document === 'undefined') return { bump: null, rough: null };
    let seed = 2026;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const bump = makeCanvasTexture(THREE, 256, 256, (ctx, w, h) => {
      const img = ctx.createImageData(w, h);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = clamp(Math.floor(115 + (rand() - 0.5) * 90), 25, 230);
        d[i] = d[i + 1] = d[i + 2] = v;
        d[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    }, [4, 4]);
    const rough = makeCanvasTexture(THREE, 256, 256, (ctx, w, h) => {
      const img = ctx.createImageData(w, h);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = clamp(Math.floor(148 + (rand() - 0.5) * 52), 95, 220);
        d[i] = d[i + 1] = d[i + 2] = v;
        d[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    }, [4, 4]);
    _sharedSandTex = { bump, rough };
    return _sharedSandTex;
  }

  function createMaterials(THREE) {
    const maps = getSandblastedMaps(THREE);
    const sandOpt = maps.bump ? {
      bumpMap: maps.bump,
      bumpScale: 0.00055,
      roughnessMap: maps.rough
    } : {};
    const linCol = (hex) => {
      const c = new THREE.Color(hex);
      if (typeof c.convertSRGBToLinear === 'function') c.convertSRGBToLinear();
      return c;
    };
    const std = (color, roughness, metalness, extra, envI) =>
      new THREE.MeshStandardMaterial(Object.assign({
        color: linCol(color), roughness, metalness, envMapIntensity: envI !== undefined ? envI : 0.65, side: THREE.DoubleSide
      }, extra || {}));
    const phys = (color, roughness, metalness, clearcoat, extra, envI) => {
      if (typeof THREE.MeshPhysicalMaterial === 'function') {
        return new THREE.MeshPhysicalMaterial(Object.assign({
          color: linCol(color), roughness, metalness, envMapIntensity: envI !== undefined ? envI : 0.65,
          clearcoat: clearcoat || 0.10, clearcoatRoughness: 0.25, side: THREE.DoubleSide
        }, extra || {}));
      }
      return std(color, roughness, metalness, extra, envI);
    };

    return {
      grundfos_red_cast:  phys(0x8c1118, 0.45, 0.16, 0.06, sandOpt, 0.65),
      grundfos_red_motor: phys(0x9c141d, 0.34, 0.22, 0.12, null, 0.70),
      cast_black:         std(0x181b20, 0.44, 0.24, sandOpt, 0.55),
      thread_dark:        std(0x3a404a, 0.24, 0.84, null, 0.90),
      machined_steel:     std(0xc2cad3, 0.20, 0.86, null, 0.82),
      clamp_silver:       std(0xd6dce2, 0.18, 0.88, null, 0.85),
      stainless_bolt:     std(0xe2e7ee, 0.16, 0.88, null, 0.85),
      poly_black:         std(0x16181c, 0.54, 0.02, null, 0.24),
      poly_anthracite:    std(0x363b42, 0.44, 0.05, null, 0.30),
      poly_dark_grey:     std(0x292d34, 0.46, 0.04, null, 0.28),
      poly_titan_grey:    std(0x4d535c, 0.38, 0.12, null, 0.45),
      poly_light_grey:    std(0x8f96a0, 0.36, 0.12, null, 0.48),
      knob_grey:          std(0xd2d8de, 0.30, 0.04, null, 0.45),
      chrome_ring:        std(0xd0d7df, 0.22, 0.84, null, 0.78),
      display_black:      phys(0x0f1216, 0.18, 0.04, 0.50, null, 0.24),
      wilo_green_cast:    phys(0x1e6b4a, 0.45, 0.16, 0.06, sandOpt, 0.62),
      wilo_green_motor:   phys(0x257854, 0.33, 0.22, 0.12, null, 0.66),
      wilo_green_button:  phys(0x1e8a5c, 0.34, 0.04, 0.10, null, 0.48),
      wilo_thread_green:  std(0x22704e, 0.26, 0.55, null, 0.78),
      impeller_black:     std(0x1d2127, 0.38, 0.05, null, 0.45),
      rotor_stainless:    std(0xd4dae2, 0.16, 0.88, null, 0.82),
      ceramic_shaft:      std(0xeef1f5, 0.18, 0.02, null, 0.50),
      brass_vent:         std(0xd6b46b, 0.18, 0.86, null, 0.82),
      steel_vent:         std(0xc8cfd8, 0.15, 0.90, null, 0.84)
    };
  }

  // ---------------------------------------------------------------------------
  // 1024x1024 YUQORI ANIQLIKDAGI OEM PBR VA EMISSIVE CANVASTEXTURE DVIGATELI
  // ---------------------------------------------------------------------------
  const SEVEN_SEG_MAP = {
    '0': [1, 1, 1, 1, 1, 1, 0],
    '1': [0, 1, 1, 0, 0, 0, 0],
    '2': [1, 1, 0, 1, 1, 0, 1],
    '3': [1, 1, 1, 1, 0, 0, 1],
    '4': [0, 1, 1, 0, 0, 1, 1],
    '5': [1, 0, 1, 1, 0, 1, 1],
    '6': [1, 0, 1, 1, 1, 1, 1],
    '7': [1, 1, 1, 0, 0, 0, 0],
    '8': [1, 1, 1, 1, 1, 1, 1],
    '9': [1, 1, 1, 1, 0, 1, 1],
    '-': [0, 0, 0, 0, 0, 0, 1]
  };

  function drawOneSevenSegDigit(ctx, ch, x, y, w, h, t, onCol, offCol) {
    const mask = SEVEN_SEG_MAP[ch] || [0, 0, 0, 0, 0, 0, 0];
    const g = t * 0.42;
    const hh = h * 0.5;
    const drawSeg = (on, pts) => {
      const c = on ? onCol : offCol;
      if (!c) return;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.fill();
    };
    const sk = t * 0.25;
    // a (top)
    drawSeg(mask[0], [[x + g + sk, y], [x + w - g + sk, y], [x + w - t - g + sk, y + t], [x + t + g + sk, y + t]]);
    // b (top-right)
    drawSeg(mask[1], [[x + w + sk, y + g], [x + w, y + hh - g], [x + w - t, y + hh - t * 0.5 - g], [x + w - t + sk, y + t + g]]);
    // c (bot-right)
    drawSeg(mask[2], [[x + w, y + hh + g], [x + w - sk, y + h - g], [x + w - t - sk, y + h - t - g], [x + w - t, y + hh + t * 0.5 + g]]);
    // d (bottom)
    drawSeg(mask[3], [[x + t + g - sk, y + h - t], [x + w - t - g - sk, y + h - t], [x + w - g - sk, y + h], [x + g - sk, y + h]]);
    // e (bot-left)
    drawSeg(mask[4], [[x, y + hh + g], [x + t, y + hh + t * 0.5 + g], [x + t - sk, y + h - t - g], [x - sk, y + h - g]]);
    // f (top-left)
    drawSeg(mask[5], [[x + sk, y + g], [x + t + sk, y + t + g], [x + t, y + hh - t * 0.5 - g], [x, y + hh - g]]);
    // g (mid)
    drawSeg(mask[6], [[x + g, y + hh], [x + t, y + hh - t * 0.5], [x + w - t, y + hh - t * 0.5], [x + w - g, y + hh], [x + w - t, y + hh + t * 0.5], [x + t, y + hh + t * 0.5]]);
  }

  function drawSevenSegText(ctx, text, cx, cy, digitH, onCol, offCol) {
    const str = String(text);
    const dw = digitH * 0.56;
    const gap = digitH * 0.16;
    const th = Math.max(3, digitH * 0.135);
    let totalW = 0;
    for (let i = 0; i < str.length; i++) {
      totalW += (str[i] === '.') ? digitH * 0.22 : (dw + gap);
    }
    if (totalW > 0) totalW -= gap;
    let curX = cx - totalW * 0.5;
    const topY = cy - digitH * 0.5;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === '.') {
        ctx.fillStyle = onCol;
        ctx.beginPath();
        ctx.arc(curX + digitH * 0.06, topY + digitH - th * 0.55, th * 0.65, 0, Math.PI * 2);
        ctx.fill();
        curX += digitH * 0.22;
      } else {
        drawOneSevenSegDigit(ctx, ch, curX, topY, dw, digitH, th, onCol, offCol);
        curX += dw + gap;
      }
    }
  }

  const GRUNDFOS_SCREW_SVG_PATHS = [
    'M166.531 97.613c.402.258 1.109.906 1.676 1.473.533.533 1.215 1.242 1.512 1.676l-5.945 5.947h-6.338l9.095-9.096z',
    'M181.943 82.207v6.336l-9.521 9.522c-.5-.537-.975-1.025-1.496-1.535-5.389-5.303-10.918-8.414-12.395-6.962-1.146 1.129.531 4.639 3.662 8.47l-1.309 1.303c-2.4-2.873-4.248-5.796-5.213-8.259-.748-1.909-1.24-4.294-.008-5.527 1.105-1.105 3.342-.993 6.293.329 2.992 1.34 6.414 3.768 9.572 6.737l10.415-10.414z',
    'M176.604 97.932c2.176 2.576 4.512 6.26 5.342 8.777h-3.516c-.768-1.975-2.664-4.855-4.189-6.418l2.363-2.359z'
  ];
  const GRUNDFOS_WORD_SVG_PATH =
    'M60.079 97.703v5.287c.002 1.422-.332 2.021-1.07 2.631-1.146.947-3.369 1.348-5.926 1.348s-4.699-.4-5.846-1.348c-.736-.609-1.088-1.209-1.088-2.631v-5.287h4.778v4.963c0 1.721.759 2.26 2.201 2.26 1.445 0 2.195-.539 2.194-2.26v-4.963h4.757z' +
    'M72.967 106.707l-6.771-4.564v4.564H63.37v-9.004h4.079l6.768 4.608v-4.608h2.81v9.004h-4.06z' +
    'M85.342 99.746h2.184c2.166 0 3.396.547 3.396 2.459 0 1.785-1.23 2.457-3.396 2.457h-2.182l-.002-4.916zm-4.75-2.043v9.004h7.424c5.409 0 7.923-.965 7.923-4.523s-2.514-4.48-7.926-4.48h-7.421v-.001z' +
    'M124.213 102.205c0 1.99-1.004 2.713-3.301 2.713-2.047 0-3.271-.723-3.271-2.713 0-2 1.225-2.709 3.27-2.709 2.091 0 3.302.709 3.302 2.709zm5.189-.06c0-2.898-2.59-4.709-8.451-4.709-5.934 0-8.494 1.793-8.494 4.721 0 3.246 2.561 4.816 8.494 4.816 5.861 0 8.451-1.578 8.451-4.828z' +
    'M35.807 102.354l2.958 4.354h5.218l-3.037-3.902c.488-.055 2.45-.207 2.45-2.543 0-2.543-3.055-2.559-5.021-2.559h-8.861v9.004h4.717l.002-7.137h2.189c1.055 0 2.018.197 2.018 1.266.001 1.184-.419 1.517-2.633 1.517z' +
    'M103.701 99.857h6.469l1.35-2.154H98.859v9.004h4.842v-2.617h5.26l1.351-2.147h-6.611v-2.086z' +
    'M10.81 102.316c0 3.291 2.67 4.607 8.555 4.607 2.556 0 4.969-.164 6.907-.523v-4.178h-4.746v2.504a13.08 13.08 0 0 1-1.708.111c-3.308 0-3.939-1.207-3.939-2.572 0-1.311.756-2.629 4.276-2.629 1.931 0 3.11.111 4.851.408l1.345-2.141a54.107 54.107 0 0 0-6.959-.406c-5.861.001-8.582 1.542-8.582 4.819z' +
    'M131.199 106.717c2.082.182 2.988.305 6.785.305 5.512 0 7.932-.793 7.932-3.004 0-1.963-2.666-2.432-5.152-2.801-2.053-.305-3.26-.297-3.26-1.131s2.123-.793 3.496-.793c.713 0 2.389.09 3.486.307l1.17-1.9c-.914-.102-3.375-.307-6.123-.307-4.947 0-7.961.707-7.961 2.668 0 2.078 2.637 2.367 5.207 2.754 2.076.312 3.191.295 3.191 1.109 0 .918-1.822.969-3.66.969-.779 0-2.4-.09-3.748-.396l-1.363 2.22z';
  const WILO_WORD_SVG_PATHS = [
    'm 346.69,391.693 c -1.267,-1.696 -3.619,-3.193 -7.459,-3.193 -3.84,0 -6.724,1.497 -8.648,3.193 -2.819,2.445 -3.99,5.389 -4.9,10.079 -0.922,4.738 -0.896,7.683 0.975,10.127 1.266,1.696 3.567,3.193 7.407,3.193 3.84,0 6.773,-1.497 8.7,-3.193 2.818,-2.444 3.988,-5.389 4.909,-10.127 0.911,-4.69 0.886,-7.634 -0.984,-10.079 z m -5.499,10.078 c -0.523,2.693 -1.119,4.988 -2.728,6.336 -0.894,0.748 -1.969,1.146 -3.265,1.146 -1.297,0 -2.167,-0.398 -2.77,-1.146 -1.085,-1.348 -0.788,-3.643 -0.265,-6.336 0.523,-2.695 1.109,-4.939 2.717,-6.287 0.895,-0.748 1.919,-1.147 3.215,-1.147 1.297,0 2.217,0.399 2.819,1.147 1.087,1.348 0.801,3.592 0.277,6.287 z m -23.024,5.189 5.38,-27.689 h -6.483 l -5.457,28.089 c -0.718,3.691 0.799,7.434 6.136,7.434 h 3.69 l 1.066,-5.488 h -2.494 c -1.646,-0.001 -2.139,-0.8 -1.838,-2.346 z m -25.006,-18.161 -6.491,16.064 -2.215,-16.064 h -5.069 l -8.407,16.064 -1.068,-16.064 h -6.69 l 2.737,25.994 h 5.668 l 8.605,-16.314 2.266,16.314 h 5.668 l 9.333,-20.511 2.017,-0.001 c 1.646,-0.007 2.142,0.789 1.849,2.336 l -3.494,18.192 h 6.482 l 3.57,-18.62 c 0.701,-3.695 -0.832,-7.43 -6.168,-7.406 l -8.593,0.016 z',
    'm 306.179,386.583 c 2.172,0 3.934,-1.762 3.934,-3.935 0,-2.172 -1.762,-3.934 -3.934,-3.934 -2.171,0 -3.932,1.761 -3.932,3.934 0,2.173 1.761,3.935 3.932,3.935 z'
  ];

  function drawGrundfosSpiral(ctx, cx, cy, r, col) {
    // 1:1 official 1955 Grundfos Archimedes Screw SVG paths (cx=168.45, cy=94.46, w=26.99, h=24.50)
    ctx.save();
    ctx.translate(cx, cy);
    const sc = (r * 2.0) / 27.0;
    ctx.scale(sc, sc);
    ctx.translate(-168.45, -94.46);
    ctx.fillStyle = col;
    if (typeof Path2D !== 'undefined') {
      for (let i = 0; i < GRUNDFOS_SCREW_SVG_PATHS.length; i++) {
        ctx.fill(new Path2D(GRUNDFOS_SCREW_SVG_PATHS[i]), 'evenodd');
      }
    }
    ctx.restore();
  }

  function drawGrundfosWordmark(ctx, cx, cy, targetW, col) {
    // 1:1 official Grundfos geometric wordmark (cx=78.365, cy=102.23, w=135.11, h=9.586)
    ctx.save();
    ctx.translate(cx, cy);
    const sc = targetW / 135.11;
    ctx.scale(sc, sc);
    ctx.translate(-78.365, -102.23);
    ctx.fillStyle = col;
    if (typeof Path2D !== 'undefined') {
      ctx.fill(new Path2D(GRUNDFOS_WORD_SVG_PATH), 'evenodd');
    } else {
      ctx.font = '900 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('GRUNDFOS', 78.365, 102.23);
    }
    ctx.restore();
  }

  function drawWiloWordmark(ctx, cx, cy, targetW, col) {
    // 1:1 official Wikimedia WILO 2013 wordmark (cx=305.74, cy=396.90, w=85.04, h=36.38)
    ctx.save();
    ctx.translate(cx, cy);
    const sc = targetW / 85.04;
    ctx.scale(sc, sc);
    ctx.translate(-305.74, -396.90);
    ctx.fillStyle = col;
    if (typeof Path2D !== 'undefined') {
      for (let i = 0; i < WILO_WORD_SVG_PATHS.length; i++) {
        ctx.fill(new Path2D(WILO_WORD_SVG_PATHS[i]), 'evenodd');
      }
    } else {
      ctx.font = '900 32px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('wilo', 305.74, 396.90);
    }
    ctx.restore();
  }

  function drawControlModeIcon(ctx, x, y, s, type, strokeCol, fillCol) {
    ctx.save();
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = Math.max(2, s * 0.10);
    ctx.strokeRect(x - s * 0.5, y - s * 0.5, s, s);
    ctx.strokeStyle = fillCol || strokeCol;
    ctx.lineWidth = Math.max(2, s * 0.11);
    ctx.beginPath();
    if (type === 'pp') {
      // Diagonal proportional pressure curve
      ctx.moveTo(x - s * 0.30, y + s * 0.26);
      ctx.lineTo(x + s * 0.26, y - s * 0.20);
      ctx.lineTo(x + s * 0.26, y + s * 0.26);
      ctx.stroke();
    } else {
      // Flat constant pressure curve
      ctx.moveTo(x - s * 0.30, y - s * 0.08);
      ctx.lineTo(x + s * 0.24, y - s * 0.08);
      ctx.lineTo(x + s * 0.24, y + s * 0.26);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStarRsNameplate(ctx, w, h, spec, modeVal) {
    // Crisp brushed silver-white aluminum nameplate (high-contrast coal-black ink matching wilo_star_rs.png!)
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#eef2f6');
    grad.addColorStop(0.5, '#dde3ea');
    grad.addColorStop(1, '#e8edf2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle brushed grain lines
    ctx.strokeStyle = 'rgba(15,23,42,0.04)';
    ctx.lineWidth = 1;
    for (let y = 0; y < h; y += 6) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Thick coal-black divider bar across upper third (matching wilo_star_rs.png!)
    const divY = h * 0.36;
    ctx.fillStyle = '#050709';
    ctx.fillRect(0, divY, w * 0.31, 6);
    ctx.fillRect(w * 0.69, divY, w * 0.31, 6);

    const spd = clamp(Math.round(Number(modeVal) || 3), 1, 3);
    const tz = spec.tezlik || [{ p1: 28 }, { p1: 38 }, { p1: 48 }];

    // Left quadrant: Electrical rating & 3-speed W table
    ctx.fillStyle = '#050709';
    ctx.textAlign = 'left';
    ctx.font = 'bold 28px -apple-system, Arial, sans-serif';
    ctx.fillText('1~230V/50Hz', w * 0.13, h * 0.43);
    ctx.font = 'bold 24px -apple-system, Arial, sans-serif';
    ctx.fillText('I max 0.24A', w * 0.10, h * 0.478);
    ctx.fillText('1.7 μF', w * 0.10, h * 0.518);

    // 3-step power table (matching wilo_star_rs.png bars + arrow)
    ctx.strokeStyle = '#050709';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w * 0.27, h * 0.62, w * 0.065, Math.PI * 0.70, Math.PI * 1.25);
    ctx.stroke();
    ctx.fillStyle = '#050709';
    ctx.fillRect(w * 0.145, h * 0.55, 38, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('W', w * 0.158, h * 0.570);

    for (let i = 0; i < 3; i++) {
      const idx = 2 - i; // III top, II mid, I bot
      const ry = h * (0.604 + i * 0.044);
      const isAct = (idx + 1 === spd);
      ctx.fillStyle = isAct ? '#0f7a4a' : '#050709';
      ctx.fillRect(w * 0.145, ry - 15, 30 - i * 5, 14);
      ctx.fillStyle = isAct ? '#0b5c37' : '#050709';
      ctx.font = 'bold 26px monospace';
      ctx.fillText(String(tz[idx] ? tz[idx].p1 : (48 - i * 10)), w * 0.21, ry - 1);
    }

    ctx.fillStyle = '#050709';
    ctx.font = 'bold 21px -apple-system, Arial, sans-serif';
    ctx.fillText('Made by Wilo', w * 0.17, h * 0.735);

    // Exact model & article
    ctx.font = '900 31px -apple-system, Arial, sans-serif';
    ctx.fillText(spec.model, w * 0.26, h * 0.79);
    ctx.font = 'bold 22px monospace';
    ctx.fillText('Art.-No. ' + (spec.factory.artNo || '4032954'), w * 0.29, h * 0.835);

    // Right quadrant: IP44 / PN 10 / TF110 / CE / GS
    ctx.textAlign = 'right';
    ctx.font = 'bold 25px -apple-system, Arial, sans-serif';
    ctx.fillText('IP44', w * 0.86, h * 0.43);
    ctx.fillText('PN 10', w * 0.89, h * 0.478);
    ctx.fillText('TF110', w * 0.90, h * 0.522);

    ctx.textAlign = 'center';
    ctx.font = 'bold 25px -apple-system, Arial, sans-serif';
    ctx.fillText('CE   GS', w * 0.81, h * 0.59);
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText('WILO SE', w * 0.78, h * 0.67);
    ctx.fillText('Dortmund Germany', w * 0.74, h * 0.706);

    // Iconic bold lower-center/right official 'wilo' vector wordmark
    drawWiloWordmark(ctx, w * 0.58, h * 0.89, w * 0.19, '#050709');
  }

  function drawStarRsSideLogo(ctx, w, h) {
    ctx.fillStyle = '#257854';
    ctx.fillRect(0, 0, w, h);
    drawWiloWordmark(ctx, w * 0.50, h * 0.50, w * 0.52, '#f8fafc');
  }

  function drawUpsNameplate(ctx, w, h, spec, modeVal) {
    // Matte-black Grundfos nameplate ring (hole center r < 0.32*512 opens to polished steel slotted vent!)
    ctx.fillStyle = '#181b20';
    ctx.fillRect(0, 0, w, h);

    // Top 1:1 Archimedes screw + official GRUNDFOS vector wordmark
    drawGrundfosSpiral(ctx, w * 0.50, h * 0.138, 42, '#f8fafc');
    drawGrundfosWordmark(ctx, w * 0.50, h * 0.228, w * 0.39, '#f8fafc');

    const spd = clamp(Math.round(Number(modeVal) || 3), 1, 3);
    const tz = spec.tezlik || [{ p1: 25, hMax: 2.5 }, { p1: 35, hMax: 3.3 }, { p1: 45, hMax: 4.0 }];

    // Left quadrant: Type, V~Hz, H(m) | P1(W) 3-row table
    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'left';
    ctx.font = 'bold 23px -apple-system, Arial, sans-serif';
    ctx.fillText('Type ' + spec.model, w * 0.13, h * 0.34);
    ctx.font = '600 21px sans-serif';
    ctx.fillText('230V ~ 50Hz', w * 0.12, h * 0.385);
    ctx.fillText('P1 max ' + (tz[2] ? tz[2].p1 : 45) + 'W   μF', w * 0.10, h * 0.43);

    // Table lines
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.09, h * 0.505); ctx.lineTo(w * 0.34, h * 0.505);
    ctx.moveTo(w * 0.09, h * 0.560); ctx.lineTo(w * 0.34, h * 0.560);
    ctx.moveTo(w * 0.21, h * 0.515); ctx.lineTo(w * 0.21, h * 0.77);
    ctx.stroke();

    ctx.font = 'bold 21px monospace';
    ctx.fillText('Q= ' + (spec.qMax || 3.2) + ' m³/h', w * 0.10, h * 0.49);
    ctx.fillText('H(m)  P1(W)', w * 0.095, h * 0.545);

    for (let i = 0; i < 3; i++) {
      const idx = 2 - i;
      const ry = h * (0.61 + i * 0.06);
      const isAct = (idx + 1 === spd);
      ctx.strokeStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(w * 0.09, ry + 10); ctx.lineTo(w * 0.34, ry + 10);
      ctx.stroke();

      ctx.fillStyle = isAct ? '#4ade80' : '#f1f5f9';
      ctx.font = 'bold 22px monospace';
      const hm = (tz[idx] && tz[idx].hMax) ? tz[idx].hMax.toFixed(1) : (4.0 - i).toFixed(1);
      const pw = (tz[idx] && tz[idx].p1) ? tz[idx].p1 : (45 - i * 10);
      ctx.fillText(hm, w * 0.10, ry);
      ctx.fillText(String(pw), w * 0.225, ry);

      // Step bars at right of table
      ctx.fillStyle = isAct ? '#4ade80' : '#94a3b8';
      for (let b = 0; b <= idx; b++) {
        ctx.fillRect(w * 0.35 + b * 7, ry - 12, 5, 12);
      }
    }

    // Right quadrant: P/N, GF, IP44, TF110, Max 1.0 MPa
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 21px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('P/N: ' + (spec.factory.artNo || '96281384'), w * 0.64, h * 0.34);
    ctx.fillText('PC: 2438', w * 0.72, h * 0.39);
    ctx.fillText('GF', w * 0.75, h * 0.56);
    ctx.fillText('IP44', w * 0.74, h * 0.62);
    ctx.fillText('TF110', w * 0.72, h * 0.68);
    ctx.fillText('Max. 1.0 MPa', w * 0.63, h * 0.74);
  }

  function drawAlpha2Textures(ctx, emCtx, w, h, spec, modeVal) {
    // Satin dark faceplate
    ctx.fillStyle = '#12151a';
    ctx.fillRect(0, 0, w, h);
    emCtx.fillStyle = '#000000';
    emCtx.fillRect(0, 0, w, h);

    // Top 1:1 Grundfos Archimedes screw + official GRUNDFOS wordmark + ALPHA2
    drawGrundfosSpiral(ctx, w * 0.50, h * 0.132, 37, '#f8fafc');
    drawGrundfosWordmark(ctx, w * 0.50, h * 0.210, w * 0.36, '#f8fafc');
    ctx.fillStyle = '#cbd5e1';
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px -apple-system, Arial, sans-serif';
    ctx.fillText('ALPHA2', w * 0.50, h * 0.262);

    // Center 7-segment green LED (digits + ghost '88') + 'W' / 'm³/h'
    const pt = evalPumpPoint(spec, spec.qMax * 0.42, modeVal);
    drawSevenSegText(ctx, '88', w * 0.44, h * 0.395, 112, '#1e2722', '#1a201d');
    drawSevenSegText(ctx, String(pt.P1), w * 0.44, h * 0.395, 112, '#6ee747', null);
    drawSevenSegText(emCtx, String(pt.P1), w * 0.44, h * 0.395, 112, '#6ee747', null);

    ctx.fillStyle = '#6ee747';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('W', w * 0.615, h * 0.375);
    emCtx.fillStyle = '#6ee747';
    emCtx.font = 'bold 34px sans-serif';
    emCtx.textAlign = 'left';
    emCtx.fillText('W', w * 0.615, h * 0.375);

    ctx.fillStyle = '#475569';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('m³/h', w * 0.615, h * 0.435);

    // Left indicators: III II I + glowing AUTO ADAPT
    ctx.fillStyle = '#4b5563';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('III   II   I', w * 0.26, h * 0.545);

    ctx.fillStyle = '#6ee747';
    ctx.font = 'italic bold 36px -apple-system, Arial, sans-serif';
    ctx.fillText('AUTO', w * 0.50, h * 0.525);
    ctx.font = 'italic bold 26px -apple-system, Arial, sans-serif';
    ctx.fillText('ADAPT', w * 0.50, h * 0.562);

    emCtx.fillStyle = '#6ee747';
    emCtx.textAlign = 'center';
    emCtx.font = 'italic bold 36px -apple-system, Arial, sans-serif';
    emCtx.fillText('AUTO', w * 0.50, h * 0.525);
    emCtx.font = 'italic bold 26px -apple-system, Arial, sans-serif';
    emCtx.fillText('ADAPT', w * 0.50, h * 0.562);

    // Right indicators: 4 ascending bars + 2 curve icons
    for (let i = 0; i < 4; i++) {
      const bx = w * (0.66 + i * 0.048);
      const bh = 16 + i * 8;
      const on = i < Math.max(1, Math.round(clamp(Number(modeVal) || 0.75, 0.25, 1.0) * 4));
      ctx.fillStyle = on ? '#6ee747' : '#3f4752';
      ctx.fillRect(bx, h * 0.525 - bh, 34, bh);
      if (on) {
        emCtx.fillStyle = '#6ee747';
        emCtx.fillRect(bx, h * 0.525 - bh, 34, bh);
      }
    }
    drawControlModeIcon(ctx, w * 0.71, h * 0.565, 34, 'pp', '#3f4752', '#4b5563');
    drawControlModeIcon(ctx, w * 0.79, h * 0.565, 34, 'cp', '#3f4752', '#4b5563');

    // Left (0.310, 0.702), Mid (0.500, 0.727), Right (0.690, 0.702) aligned 1:1 inside 3D alpha_rings (r=5.2mm)
    const lx = w * 0.310, ly = h * 0.702;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(lx - 10, ly - 2, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 3;
    for (let ir = 0; ir < 8; ir++) {
      const a = ir * Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(lx - 10 + 13 * Math.cos(a), ly - 2 + 13 * Math.sin(a));
      ctx.lineTo(lx - 10 + 18 * Math.cos(a), ly - 2 + 18 * Math.sin(a));
      ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(lx + 14, ly + 2, 12, -Math.PI * 0.45, Math.PI * 0.55); ctx.fill();
    ctx.fillStyle = '#12151a';
    ctx.beginPath(); ctx.arc(lx + 10, ly + 0, 10, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.font = '900 46px sans-serif';
    ctx.fillText('>', w * 0.500, h * 0.742);
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('W', w * 0.690, h * 0.698);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('m³/h', w * 0.690, h * 0.725);
  }

  function drawMagna1CoverTex(ctx, w, h, spec) {
    // Deep matte-black teardrop D-cover + vertical white GRUNDFOS + 90°-rotated Archimedes screw on right wing
    ctx.fillStyle = '#0e1013';
    ctx.fillRect(0, 0, w, h);

    const f = (spec && spec.factory) ? spec.factory : { B1: 84, B2: 164, L5: 166 };
    const physW = (f.B1 || 84) + (f.B2 || 164);
    const physH = f.L5 || 166;
    const xScale = physH / Math.max(1, physW); // Compensate planar front_y UV aspect ratio for true 1:1 isotropy!

    ctx.save();
    ctx.translate(w * 0.805, h * 0.50);
    ctx.scale(xScale, 1.0);
    ctx.rotate(Math.PI * 0.5); // Vertical lockup rotated 90° CW: GRUNDFOS at top -> Archimedes screw below!
    drawGrundfosWordmark(ctx, -h * 0.085, 0, h * 0.52, '#f8fafc');
    drawGrundfosSpiral(ctx, h * 0.275, 0, h * 0.070, '#f8fafc');
    ctx.restore();
  }

  function drawMagna1DialTextures(ctx, emCtx, w, h, spec, modeVal) {
    // 100% ROUND MAGNA1 control dial (NO fake "6.1m . 63W" text!)
    ctx.fillStyle = '#16191d';
    ctx.fillRect(0, 0, w, h);
    emCtx.fillStyle = '#000000';
    emCtx.fillRect(0, 0, w, h);

    // Top Grundfos Eye (green glowing concentric ring + center dot) & IR sensor window
    const eyeX = w * 0.45, eyeY = h * 0.23;
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 18;
    ctx.beginPath(); ctx.arc(eyeX, eyeY, 46, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath(); ctx.arc(eyeX, eyeY, 16, 0, Math.PI * 2); ctx.fill();

    emCtx.strokeStyle = '#4ade80';
    emCtx.lineWidth = 18;
    emCtx.beginPath(); emCtx.arc(eyeX, eyeY, 46, 0, Math.PI * 2); emCtx.stroke();
    emCtx.fillStyle = '#4ade80';
    emCtx.beginPath(); emCtx.arc(eyeX, eyeY, 16, 0, Math.PI * 2); emCtx.fill();

    // IR optical sensor dark glossy rectangle next to eye
    ctx.fillStyle = '#090b0e';
    ctx.fillRect(w * 0.60, h * 0.15, w * 0.16, h * 0.16);
    ctx.strokeStyle = '#2d323a';
    ctx.lineWidth = 3;
    ctx.strokeRect(w * 0.60, h * 0.15, w * 0.16, h * 0.16);

    // Middle: III II I (left) + proportional/constant bars & curve icons (right)
    ctx.fillStyle = '#9ca3af';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('III   II   I', w * 0.27, h * 0.51);

    const bars = Math.max(1, Math.round(clamp(Number(modeVal) || 0.75, 0.25, 1.0) * 4));
    for (let i = 0; i < 4; i++) {
      const bx = w * (0.58 + i * 0.056);
      const bh = 16 + i * 9;
      const on = i < bars;
      ctx.fillStyle = on ? '#4ade80' : '#4b5563';
      ctx.fillRect(bx, h * 0.48 - bh, 42, bh);
      if (on) {
        emCtx.fillStyle = '#4ade80';
        emCtx.fillRect(bx, h * 0.48 - bh, 42, bh);
      }
    }
    drawControlModeIcon(ctx, w * 0.63, h * 0.535, 38, 'pp', '#4ade80', '#4ade80');
    drawControlModeIcon(emCtx, w * 0.63, h * 0.535, 38, 'pp', '#4ade80', '#4ade80');
    drawControlModeIcon(ctx, w * 0.73, h * 0.535, 38, 'cp', '#6b7280', '#6b7280');

    // Clean white MAGNA1 wordmark below center
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 40px -apple-system, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MAGNA1', w * 0.50, h * 0.655);

    // Bold '>' inside the 6 o'clock 3D ring button (aligned at v = 0.23 -> y = 0.77)
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 54px sans-serif';
    ctx.fillText('>', w * 0.50, h * 0.785);
  }

  function drawYonosPicoTextures(ctx, emCtx, w, h, spec, modeVal) {
    // Contoured glossy black lower display panel matching wilo_yonos_pico.png
    ctx.fillStyle = '#121519';
    ctx.fillRect(0, 0, w, h);
    emCtx.fillStyle = '#000000';
    emCtx.fillRect(0, 0, w, h);

    // Top-right official Wilo green vector brand mark
    drawWiloWordmark(ctx, w * 0.79, h * 0.125, w * 0.20, '#22a66e');

    // Top-left 7-segment crisp light-green LED matching wilo_yonos_pico.png
    const hDisp = (spec.hMax * clamp(Number(modeVal) || 0.75, 0.25, 1.0)).toFixed(1);
    drawSevenSegText(ctx, '8.8', w * 0.29, h * 0.34, 122, '#1b241f', '#171d1a');
    drawSevenSegText(ctx, hDisp, w * 0.29, h * 0.34, 122, '#a7f36e', null);
    drawSevenSegText(emCtx, hDisp, w * 0.29, h * 0.34, 122, '#a7f36e', null);

    ctx.fillStyle = '#a7f36e';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('m', w * 0.46, h * 0.325);
    emCtx.fillStyle = '#a7f36e';
    emCtx.font = 'bold 28px sans-serif';
    emCtx.textAlign = 'left';
    emCtx.fillText('m', w * 0.46, h * 0.325);
    ctx.fillStyle = '#64748b';
    ctx.fillText('W', w * 0.46, h * 0.38);

    // Mid-left curve icons + white collar circle around 3D Air-Vent button at (0.22*w, 0.72*h)
    drawControlModeIcon(ctx, w * 0.16, h * 0.56, 36, 'pp', '#e2e8f0', '#e2e8f0');
    drawControlModeIcon(ctx, w * 0.28, h * 0.56, 36, 'cp', '#e2e8f0', '#e2e8f0');
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(w * 0.22, h * 0.72, 42, 0, Math.PI * 2); ctx.stroke();

    // Scale arcs centered EXACTLY around 3D green knob at (0.667*w, 0.680*h)
    const kx = w * 0.667, ky = h * 0.680;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(kx, ky, w * 0.245, Math.PI * 0.82, Math.PI * 1.48); ctx.stroke();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(kx, ky, w * 0.245, -Math.PI * 0.45, Math.PI * 0.22); ctx.stroke();

    // Ticks around scale
    ctx.fillStyle = '#f8fafc';
    for (let t = 0; t <= 10; t++) {
      const a = Math.PI * (0.85 + t * 0.13);
      ctx.beginPath();
      ctx.arc(kx + w * 0.215 * Math.cos(a), ky + w * 0.215 * Math.sin(a), 4, 0, Math.PI * 2);
      ctx.fill();
    }
    drawControlModeIcon(ctx, kx - w * 0.12, ky + h * 0.21, 36, 'pp', '#cbd5e1', '#cbd5e1');
    drawControlModeIcon(ctx, kx + w * 0.12, ky + h * 0.21, 36, 'cp', '#cbd5e1', '#cbd5e1');
  }

  function drawYonosMaxoTextures(ctx, emCtx, w, h, spec, modeVal) {
    // Embedded dark control bezel matching wilo_yonos_maxo.png
    ctx.fillStyle = '#191c20';
    ctx.fillRect(0, 0, w, h);
    emCtx.fillStyle = '#000000';
    emCtx.fillRect(0, 0, w, h);

    // Top-left official Wilo green vector wordmark
    drawWiloWordmark(ctx, w * 0.19, h * 0.20, w * 0.22, '#22a878');

    // Top-center/right 7-segment green LED
    const hDisp = (spec.hMax * clamp(Number(modeVal) || 0.75, 0.25, 1.0)).toFixed(1);
    drawSevenSegText(ctx, '8.8', w * 0.62, h * 0.24, 152, '#222b25', '#1d2420');
    drawSevenSegText(ctx, hDisp, w * 0.62, h * 0.24, 152, '#84e84c', null);
    drawSevenSegText(emCtx, hDisp, w * 0.62, h * 0.24, 152, '#84e84c', null);

    // Side control mode icons (dp-v left, dp-c right)
    drawControlModeIcon(ctx, w * 0.21, h * 0.46, 62, 'pp', '#f8fafc', '#f8fafc');
    drawControlModeIcon(ctx, w * 0.79, h * 0.46, 62, 'cp', '#f8fafc', '#f8fafc');

    // Bottom center scale around 3D green knob at (0.50*w, 0.70*h)
    const kx = w * 0.50, ky = h * 0.70;
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('1  2  3', kx, ky - h * 0.21);

    // Thick white curved arc brackets flanking the green knob
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(kx, ky, w * 0.215, Math.PI * 0.78, Math.PI * 1.24); ctx.stroke();
    ctx.beginPath(); ctx.arc(kx, ky, w * 0.215, -Math.PI * 0.24, Math.PI * 0.22); ctx.stroke();
  }

  // ---------------------------------------------------------------------------
  // BLENDER MESH DEKODER (Int16 @ POS_SCALE=50000 / Int8 / Uint16 index + optional Uint16 UV)
  // ---------------------------------------------------------------------------
  function getBlenderBundle() {
    if (typeof globalThis !== 'undefined' && globalThis.HvacNasosBlenderMeshes) return globalThis.HvacNasosBlenderMeshes;
    if (typeof window !== 'undefined' && window.HvacNasosBlenderMeshes) return window.HvacNasosBlenderMeshes;
    if (typeof self !== 'undefined' && self.HvacNasosBlenderMeshes) return self.HvacNasosBlenderMeshes;
    if (typeof module === 'object' && typeof require === 'function') {
      try { return require('./nasos-blender-meshes.js'); } catch (_) {}
    }
    return null;
  }

  function decodeB64Bytes(b64) {
    if (typeof Buffer !== 'undefined') {
      const buf = Buffer.from(b64, 'base64');
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    }
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr.buffer;
  }

  function decodeGeometry(THREE, entry, posScale) {
    const sc = posScale || 50000.0;
    const p16 = new Int16Array(decodeB64Bytes(entry.p));
    const n8 = new Int8Array(decodeB64Bytes(entry.n));
    const idx = new Uint16Array(decodeB64Bytes(entry.i));
    const pos = new Float32Array(p16.length);
    const nrm = new Float32Array(n8.length);
    for (let i = 0; i < p16.length; i++) pos[i] = p16[i] / sc;
    for (let i = 0; i < n8.length; i++) nrm[i] = n8[i] / 127.0;
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geom.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    if (entry.u) {
      const u16 = new Uint16Array(decodeB64Bytes(entry.u));
      const uvs = new Float32Array(u16.length);
      for (let i = 0; i < u16.length; i++) uvs[i] = u16[i] / 65535.0;
      geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    }
    geom.setIndex(new THREE.BufferAttribute(idx, 1));
    geom.computeBoundingBox();
    geom.computeBoundingSphere();
    return geom;
  }

  // ---------------------------------------------------------------------------
  // NAKIDNOY GAYKA / KONTR-FLANETS VA TRUBA YORDAMCHILARI
  // ---------------------------------------------------------------------------
  function buildFittingsGroup(THREE, spec, mats) {
    const fGrp = new THREE.Group();
    fGrp.name = 'pump_fittings';
    const f = spec.factory;
    const halfL = f.L0 / 2000;
    const boreR = Math.max(0.008, (f.bore / 1000) * 0.5);

    if (f.portType === 'flange') {
      const flOdR = (f.flangeOD / 1000) * 0.5;
      const flTh = (f.flangeThick || 18) / 1000;
      const pipeOdR = boreR + 0.004;
      [-1, 1].forEach((dir) => {
        const pts = [
          new THREE.Vector2(boreR, 0),
          new THREE.Vector2(flOdR, 0),
          new THREE.Vector2(flOdR, flTh),
          new THREE.Vector2(pipeOdR, flTh),
          new THREE.Vector2(pipeOdR, flTh + 0.055),
          new THREE.Vector2(boreR, flTh + 0.055),
          new THREE.Vector2(boreR, 0)
        ];
        const g = new THREE.LatheGeometry(pts, 32);
        g.rotateX(dir > 0 ? Math.PI / 2 : -Math.PI / 2);
        const m = new THREE.Mesh(g, mats.machined_steel);
        m.position.z = dir * (halfL + 0.0015);
        fGrp.add(m);

        const pcdR = 0.055;
        [45, 135, 225, 315].forEach((deg) => {
          const a = deg * Math.PI / 180;
          const bMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.007, 0.007, flTh * 2.4, 6),
            mats.stainless_bolt
          );
          bMesh.rotation.x = Math.PI / 2;
          bMesh.position.set(pcdR * Math.cos(a), pcdR * Math.sin(a), dir * halfL);
          fGrp.add(bMesh);
        });
      });
    } else {
      const nutR = ((f.threadOD || 48) / 1000) * 0.5 + 0.005;
      const pipeOdR = boreR + 0.0035;
      const nutMat = spec.brend === 'Wilo' ? mats.machined_steel : mats.brass_vent;
      [-1, 1].forEach((dir) => {
        const nut = new THREE.Mesh(
          new THREE.CylinderGeometry(nutR, nutR, 0.022, 8),
          nutMat
        );
        nut.rotation.x = Math.PI / 2;
        nut.position.z = dir * (halfL - 0.006);
        fGrp.add(nut);

        const pts = [
          new THREE.Vector2(boreR, 0),
          new THREE.Vector2(nutR * 0.78, 0),
          new THREE.Vector2(nutR * 0.78, 0.024),
          new THREE.Vector2(pipeOdR, 0.028),
          new THREE.Vector2(pipeOdR, 0.075),
          new THREE.Vector2(boreR, 0.075),
          new THREE.Vector2(boreR, 0)
        ];
        const g = new THREE.LatheGeometry(pts, 24);
        g.rotateX(dir > 0 ? Math.PI / 2 : -Math.PI / 2);
        const tail = new THREE.Mesh(g, mats.machined_steel);
        tail.position.z = dir * halfL;
        fGrp.add(tail);
      });
    }
    return fGrp;
  }

  // ---------------------------------------------------------------------------
  // ASOSIY NASOS BUILDER + UV-MAPPED 3D PANELLAR + CUTAWAY (0% NAKLEYKA)
  // ---------------------------------------------------------------------------
  function buildPumpCore(THREE, opts) {
    const o = opts || {};
    const id = PUMP_SPECS[o.id || o.key] ? (o.id || o.key) : PUMP_IDS[0];
    const spec = getSpec(id);
    const detail = (o.detail === 'coarse') ? 'coarse' : 'fine';
    const cutaway = !!(o.cutaway || o.isCutaway);
    const showFittings = !!o.showFittings;
    let modeVal = (o.modeVal !== undefined) ? o.modeVal : (spec.tur === 'oddiy' ? 3 : 0.75);

    const bundle = getBlenderBundle();
    if (!bundle || !bundle.idToGeom || !bundle.geoms) {
      throw new Error('[HvacNasoslar3D] Blender mesh bazasi (nasos-blender-meshes.js) yuklanmagan!');
    }
    const gkey = bundle.idToGeom[id];
    const entry = bundle.geoms[gkey];
    if (!entry) {
      throw new Error('[HvacNasoslar3D] Mesh topilmadi: ' + id);
    }

    const lodParts = (detail === 'coarse' && entry.coarse) ? entry.coarse : entry.fine;
    const mats = createMaterials(THREE);

    const bodyGrp = new THREE.Group();
    bodyGrp.name = 'PUMP_BODY_' + id;
    const internalGrp = new THREE.Group();
    internalGrp.name = 'internal_pump_core';
    bodyGrp.add(internalGrp);

    const meshRefs = {};
    for (const [pname, pdat] of Object.entries(lodParts)) {
      const geom = decodeGeometry(THREE, pdat, bundle.posScale || 50000.0);
      const mat = mats[pdat.m] || mats.poly_black;
      const mesh = new THREE.Mesh(geom, mat);
      mesh.name = pname;
      mesh.castShadow = true;
      mesh.receiveShadow = false;
      if (pname.startsWith('internal_')) {
        internalGrp.add(mesh);
      } else {
        bodyGrp.add(mesh);
      }
      meshRefs[pname] = mesh;
    }

    // Bind 1024x1024 OEM PBR textures + emissiveMap directly to true UV-mapped 3D meshes!
    // Uses UV-mapped BufferGeometry and PBR materials only.
    const f = spec.factory;
    let panelTex = null;
    let panelEmissiveTex = null;
    const makePairCanvas = (sz, drawBothFn) => {
      if (typeof document === 'undefined' || !THREE.CanvasTexture) return null;
      try {
        const c1 = document.createElement('canvas'); c1.width = sz; c1.height = sz;
        const c2 = document.createElement('canvas'); c2.width = sz; c2.height = sz;
        const ctx1 = c1.getContext('2d');
        const ctx2 = c2.getContext('2d');
        if (!ctx1 || !ctx2) return null;
        drawBothFn(ctx1, ctx2, sz, sz);
        const t1 = setTexSRGB(THREE, new THREE.CanvasTexture(c1));
        const t2 = setTexSRGB(THREE, new THREE.CanvasTexture(c2));
        t1.anisotropy = 4;
        t2.anisotropy = 4;
        t1.needsUpdate = true;
        t2.needsUpdate = true;
        return { map: t1, em: t2 };
      } catch (_) {
        return null;
      }
    };

    const redrawLivePanel = (curModeVal) => {
      const ser = spec.seriya;
      if (panelTex && panelTex.image) {
        const ctx = panelTex.image.getContext('2d');
        const emCtx = (panelEmissiveTex && panelEmissiveTex.image) ? panelEmissiveTex.image.getContext('2d') : null;
        const w = panelTex.image.width, h = panelTex.image.height;
        if (ctx) {
          if (ser === 'Star-RS') drawStarRsNameplate(ctx, w, h, spec, curModeVal);
          else if (ser === 'UPS') drawUpsNameplate(ctx, w, h, spec, curModeVal);
          else if (ser === 'ALPHA2' && emCtx) drawAlpha2Textures(ctx, emCtx, w, h, spec, curModeVal);
          else if (ser === 'MAGNA1' && emCtx) drawMagna1DialTextures(ctx, emCtx, w, h, spec, curModeVal);
          else if (ser === 'Yonos PICO' && emCtx) drawYonosPicoTextures(ctx, emCtx, w, h, spec, curModeVal);
          else if (ser === 'Yonos MAXO' && emCtx) drawYonosMaxoTextures(ctx, emCtx, w, h, spec, curModeVal);
          panelTex.needsUpdate = true;
          if (panelEmissiveTex) panelEmissiveTex.needsUpdate = true;
        }
      }
    };

    if (typeof document !== 'undefined') {
      if (meshRefs.nameplate && meshRefs.nameplate.geometry.attributes.uv) {
        panelTex = makeCanvasTexture(THREE, 1024, 1024, (ctx, w, h) => {
          if (spec.seriya === 'Star-RS') drawStarRsNameplate(ctx, w, h, spec, modeVal);
          else drawUpsNameplate(ctx, w, h, spec, modeVal);
        });
        if (panelTex) {
          panelTex.anisotropy = 4;
          meshRefs.nameplate.material = new THREE.MeshStandardMaterial({
            map: panelTex,
            roughness: spec.seriya === 'Star-RS' ? 0.50 : 0.54,
            metalness: spec.seriya === 'Star-RS' ? 0.14 : 0.04,
            envMapIntensity: spec.seriya === 'Star-RS' ? 0.28 : 0.22,
            side: THREE.DoubleSide
          });
        }
      }
      if (meshRefs.led_screen && meshRefs.led_screen.geometry.attributes.uv) {
        const pair = makePairCanvas(1024, (ctx1, ctx2, w, h) => {
          if (spec.seriya === 'ALPHA2') drawAlpha2Textures(ctx1, ctx2, w, h, spec, modeVal);
          else if (spec.seriya === 'MAGNA1') drawMagna1DialTextures(ctx1, ctx2, w, h, spec, modeVal);
          else if (spec.seriya === 'Yonos PICO') drawYonosPicoTextures(ctx1, ctx2, w, h, spec, modeVal);
          else drawYonosMaxoTextures(ctx1, ctx2, w, h, spec, modeVal);
        });
        if (pair) {
          panelTex = pair.map;
          panelEmissiveTex = pair.em;
          const matProps = {
            map: panelTex,
            emissiveMap: panelEmissiveTex,
            emissive: new THREE.Color(0xffffff),
            emissiveIntensity: 1.08,
            roughness: 0.22,
            metalness: 0.03,
            envMapIntensity: 0.24,
            side: THREE.DoubleSide
          };
          meshRefs.led_screen.material = (typeof THREE.MeshPhysicalMaterial === 'function')
            ? new THREE.MeshPhysicalMaterial(Object.assign({ clearcoat: 0.45, clearcoatRoughness: 0.16 }, matProps))
            : new THREE.MeshStandardMaterial(matProps);
        }
      }
      if (spec.seriya === 'MAGNA1' && meshRefs.control_box && meshRefs.control_box.geometry.attributes.uv) {
        const boxTex = makeCanvasTexture(THREE, 1024, 1024, (ctx, w, h) => drawMagna1CoverTex(ctx, w, h, spec));
        if (boxTex) {
          boxTex.anisotropy = 4;
          meshRefs.control_box.material = new THREE.MeshStandardMaterial({
            map: boxTex,
            roughness: 0.56,
            metalness: 0.02,
            envMapIntensity: 0.24,
            side: THREE.DoubleSide
          });
        }
      }
      if (spec.seriya === 'Star-RS' && meshRefs.stator_brand && meshRefs.stator_brand.geometry.attributes.uv) {
        const brandTex = makeCanvasTexture(THREE, 512, 256, (ctx, w, h) => drawStarRsSideLogo(ctx, w, h));
        if (brandTex) {
          brandTex.anisotropy = 4;
          meshRefs.stator_brand.material = new THREE.MeshStandardMaterial({
            map: brandTex,
            roughness: 0.34,
            metalness: 0.20,
            envMapIntensity: 0.62,
            side: THREE.DoubleSide
          });
        }
      }
    }

    // Pivot rotation setup for 3D rotary switch / green knob
    const rotMesh = meshRefs.speed_switch || meshRefs.green_knob;
    let applyKnobAngle = () => {};
    if (rotMesh) {
      rotMesh.updateMatrixWorld(true);
      const kb = new THREE.Box3().setFromObject(rotMesh);
      const piv = kb.getCenter(new THREE.Vector3());
      const isBigUpsFrontDial = (spec.seriya === 'UPS' && spec.factory.ribbed && spec.model.indexOf('32-') >= 0);
      const axisDir = (spec.seriya === 'UPS' && !isBigUpsFrontDial)
        ? new THREE.Vector3(1, 0, 0)
        : new THREE.Vector3(0, 1, 0);
      let curA = 0;
      const rotM = new THREE.Matrix4();
      applyKnobAngle = (tgtA) => {
        const dA = tgtA - curA;
        if (Math.abs(dA) > 1e-6) {
          rotM.makeRotationAxis(axisDir, dA);
          rotMesh.geometry.translate(-piv.x, -piv.y, -piv.z);
          rotMesh.geometry.applyMatrix4(rotM);
          rotMesh.geometry.translate(piv.x, piv.y, piv.z);
          rotMesh.geometry.computeBoundingBox();
          rotMesh.geometry.computeBoundingSphere();
          curA = tgtA;
        }
      };
      const initFrac = (spec.tur === 'oddiy') ? ((Number(modeVal) - 1) / 2) : Number(modeVal);
      applyKnobAngle((clamp(initFrac, 0, 1) - 0.5) * Math.PI * 0.9);
    }

    const fittingsGrp = buildFittingsGroup(THREE, spec, mats);
    fittingsGrp.visible = showFittings;

    const rootGrp = new THREE.Group();
    rootGrp.name = 'NASOS_' + id;
    rootGrp.add(bodyGrp);
    rootGrp.add(fittingsGrp);

    const halfL = f.L0 / 2000;
    const ports = {
      in:     [0, 0, -halfL],
      out:    [0, 0, halfL],
      inDir:  [0, 0, -1],
      outDir: [0, 0, 1]
    };
    const connectors = [
      { id: 'inlet',  role: 'inlet',  type: f.portType, pos: [0, 0, -halfL], dir: [0, 0, -1], dn: spec.dn },
      { id: 'outlet', role: 'outlet', type: f.portType, pos: [0, 0, halfL],  dir: [0, 0, 1],  dn: spec.dn }
    ];

    const cutPlane = o.cutawayPlane || new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0.0001);
    const hasInternalAncestor = (node) => {
      let cur = node;
      while (cur && cur !== bodyGrp) {
        if (cur.name === 'internal_pump_core') return true;
        cur = cur.parent;
      }
      return false;
    };
    const applyCutaway = (active) => {
      [bodyGrp, fittingsGrp].forEach((grp) => {
        grp.traverse((ch) => {
          if (ch.isMesh && ch.material) {
            if (hasInternalAncestor(ch)) {
              if (!ch.userData._ownInternalMat) {
                ch.material = ch.material.clone();
                ch.userData._ownInternalMat = true;
              }
              ch.material.clippingPlanes = null;
              ch.material.needsUpdate = true;
            } else {
              ch.material.clipShadows = false;
              ch.material.clippingPlanes = active ? [cutPlane] : null;
              ch.material.needsUpdate = true;
            }
          }
        });
      });
    };
    if (cutaway) applyCutaway(true);

    rootGrp.ports = ports;
    rootGrp.connectors = connectors;
    rootGrp.spec = spec;
    rootGrp.userData.ports = ports;
    rootGrp.userData.connectors = connectors;
    rootGrp.userData.spec = spec;
    rootGrp.userData.setCutaway = (on) => applyCutaway(!!on);
    rootGrp.userData.setFittings = (on) => { fittingsGrp.visible = !!on; };
    rootGrp.userData.setModeVal = (v) => {
      modeVal = v;
      const frac = (spec.tur === 'oddiy') ? ((clamp(Number(v) || 3, 1, 3) - 1) / 2) : clamp(Number(v) || 0.75, 0, 1);
      applyKnobAngle((frac - 0.5) * Math.PI * 0.9);
      redrawLivePanel(modeVal);
    };

    rootGrp.updateMatrixWorld(true);
    const bbox = new THREE.Box3().setFromObject(bodyGrp);
    const sz = new THREE.Vector3();
    bbox.getSize(sz);
    const bodyBox = new THREE.Box3();
    ['volute_cast', 'machined_ports'].forEach((bn) => {
      const m = bodyGrp.getObjectByName(bn);
      if (m) bodyBox.expandByObject(m);
    });
    const bSz = new THREE.Vector3();
    bodyBox.getSize(bSz);

    const dimensionsMm = {
      x: Math.round(sz.x * 10000) / 10,
      y: Math.round(sz.y * 10000) / 10,
      z: Math.round(sz.z * 10000) / 10,
      minX: Math.round(bbox.min.x * 10000) / 10,
      maxX: Math.round(bbox.max.x * 10000) / 10,
      minY: Math.round(bbox.min.y * 10000) / 10,
      maxY: Math.round(bbox.max.y * 10000) / 10,
      minZ: Math.round(bbox.min.z * 10000) / 10,
      maxZ: Math.round(bbox.max.z * 10000) / 10
    };
    const bodyDimsMm = {
      x: Math.round(bSz.x * 10000) / 10,
      y: Math.round(bSz.y * 10000) / 10,
      z: Math.round(bSz.z * 10000) / 10
    };
    rootGrp.userData.dims = dimensionsMm;
    rootGrp.userData.bodyDims = bodyDimsMm;
    rootGrp.dimensionsMm = dimensionsMm;

    return {
      object: rootGrp,
      group: rootGrp,
      bodyGroup: bodyGrp,
      ports: ports,
      connectors: connectors,
      spec: spec,
      dimensionsMm: dimensionsMm,
      bodyDimsMm: bodyDimsMm
    };
  }

  function disposeObject(root) {
    if (!root || typeof root.traverse !== 'function') return;
    root.traverse((obj) => {
      if (obj.geometry && typeof obj.geometry.dispose === 'function') obj.geometry.dispose();
      if (obj.material) {
        const ms = Array.isArray(obj.material) ? obj.material : [obj.material];
        ms.forEach((m) => {
          if (!m) return;
          ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap'].forEach((k) => {
            if (m[k] && typeof m[k].dispose === 'function' && !(_sharedSandTex && (m[k] === _sharedSandTex.bump || m[k] === _sharedSandTex.rough))) {
              m[k].dispose();
            }
          });
          if (typeof m.dispose === 'function') m.dispose();
        });
      }
    });
    if (root.parent) root.parent.remove(root);
  }

  function create(THREE, opt) {
    const T = THREE || (typeof globalThis !== 'undefined' ? globalThis.THREE : null);
    if (!T) throw new Error('[HvacNasoslar3D] THREE uzatilishi shart');
    const defaults = opt || {};
    return {
      PUMP_IDS: PUMP_IDS,
      PUMP_SPECS: PUMP_SPECS,
      SERIES_LIST: SERIES_LIST,
      getSpec: getSpec,
      evalPumpPoint: evalPumpPoint,
      buildPump: (opts) => buildPumpCore(T, Object.assign({}, defaults, opts)),
      disposeObject: disposeObject
    };
  }

  return {
    version: '1.0.0',
    PUMP_IDS: PUMP_IDS,
    PUMP_SPECS: PUMP_SPECS,
    SERIES_LIST: SERIES_LIST,
    getSpec: getSpec,
    evalPumpPoint: evalPumpPoint,
    create: create,
    buildPump: (opts) => {
      const T = (opts && opts.THREE) || (typeof THREE !== 'undefined' ? THREE : (typeof globalThis !== 'undefined' ? globalThis.THREE : null));
      if (!T) throw new Error('[HvacNasoslar3D] THREE topilmadi');
      return buildPumpCore(T, opts);
    },
    disposeObject: disposeObject
  };
}));
