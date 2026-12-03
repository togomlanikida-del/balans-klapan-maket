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
      "B1": 75,
      "B2": 164,
      "voluteB1": 73,
      "L5": 204,
      "boxDrop": 84,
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
      } else if (THREE.SRGBColorSpace) {
        tex.colorSpace = THREE.SRGBColorSpace;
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
    const std = (color, roughness, metalness, extra) =>
      new THREE.MeshStandardMaterial(Object.assign({
        color, roughness, metalness, envMapIntensity: 0.96, side: THREE.DoubleSide
      }, extra || {}));
    const phys = (color, roughness, metalness, clearcoat, extra) => {
      if (typeof THREE.MeshPhysicalMaterial === 'function') {
        return new THREE.MeshPhysicalMaterial(Object.assign({
          color, roughness, metalness, envMapIntensity: 1.0,
          clearcoat: clearcoat || 0.10, clearcoatRoughness: 0.25, side: THREE.DoubleSide
        }, extra || {}));
      }
      return std(color, roughness, metalness, extra);
    };

    return {
      grundfos_red_cast:  phys(0x9e191e, 0.44, 0.16, 0.06, sandOpt),
      grundfos_red_motor: phys(0xb11116, 0.34, 0.22, 0.14),
      cast_black:         std(0x1f2329, 0.46, 0.24, sandOpt),
      thread_dark:        std(0x323740, 0.24, 0.78),
      machined_steel:     std(0xc2cad3, 0.20, 0.85),
      clamp_silver:       std(0xd8dde4, 0.18, 0.88),
      stainless_bolt:     std(0xe2e7ee, 0.16, 0.88),
      poly_black:         std(0x17191d, 0.44, 0.03),
      poly_dark_grey:     std(0x2d323b, 0.42, 0.05),
      poly_light_grey:    std(0x9da5ae, 0.36, 0.10),
      knob_grey:          std(0xcfd6de, 0.30, 0.05),
      display_black:      phys(0x0f1216, 0.18, 0.05, 0.35),
      wilo_green_cast:    phys(0x008556, 0.44, 0.16, 0.06, sandOpt),
      wilo_green_motor:   phys(0x009a66, 0.32, 0.24, 0.14),
      wilo_green_button:  phys(0x18a86b, 0.34, 0.04, 0.12),
      wilo_thread_green:  std(0x0c7a52, 0.26, 0.65),
      impeller_black:     std(0x22262d, 0.36, 0.06),
      rotor_stainless:    std(0xd2d8e0, 0.16, 0.88),
      ceramic_shaft:      std(0xeceff3, 0.18, 0.02),
      brass_vent:         std(0xdcb45a, 0.18, 0.86)
    };
  }

  // ---------------------------------------------------------------------------
  // JONLI CANVASTEXTURE DISPLEYLAR VA TABLICHKALAR
  // ---------------------------------------------------------------------------
  function drawFrontSticker(ctx, w, h, spec, modeVal) {
    const ser = spec.seriya;
    if (ser === 'UPS') {
      ctx.fillStyle = '#12151a';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, w * 0.46, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px -apple-system, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GRUNDFOS', w / 2, h * 0.24);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 20px -apple-system, Arial, sans-serif';
      ctx.fillText(spec.model, w / 2, h * 0.34);

      const spd = clamp(Math.round(Number(modeVal) || 3), 1, 3);
      if (spec.tezlik && spec.tezlik.length) {
        for (let i = 0; i < 3; i++) {
          const y = h * (0.64 + i * 0.09);
          const on = (i + 1 === spd);
          ctx.fillStyle = on ? '#22c55e' : '#94a3b8';
          ctx.font = (on ? 'bold ' : '') + '18px monospace';
          ctx.fillText((i + 1) + '  ' + spec.tezlik[i].p1 + 'W', w / 2, y);
        }
      }
    } else if (ser === 'ALPHA2') {
      ctx.fillStyle = '#0d1016';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 30px -apple-system, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GRUNDFOS', w / 2, h * 0.22);
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 18px -apple-system, Arial, sans-serif';
      ctx.fillText('ALPHA2', w / 2, h * 0.30);

      const pt = evalPumpPoint(spec, spec.qMax * 0.42, modeVal);
      ctx.fillStyle = '#22c55e';
      ctx.font = 'bold 64px monospace';
      ctx.fillText(String(pt.P1), w * 0.46, h * 0.48);
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('W', w * 0.72, h * 0.44);

      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('AUTO ADAPT', w / 2, h * 0.62);

      // 3 buttons at bottom
      ['*', '>', 'W'].forEach((lbl, idx) => {
        const bx = w * (0.28 + idx * 0.22);
        const by = h * 0.78;
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(bx, by, 20, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 18px sans-serif';
        ctx.fillText(lbl, bx, by + 6);
      });
    } else if (ser === 'MAGNA1') {
      ctx.fillStyle = '#181b20';
      ctx.fillRect(0, 0, w, h);
      // Grundfos Eye green ring
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(w / 2, h * 0.28, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(w / 2, h * 0.28, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 22px -apple-system, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MAGNA1', w / 2, h * 0.60);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px monospace';
      const pt = evalPumpPoint(spec, spec.qMax * 0.40, modeVal);
      ctx.fillText(pt.H.toFixed(1) + 'm · ' + pt.P1 + 'W', w / 2, h * 0.70);

      // Bars
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = (i < 2) ? '#22c55e' : '#475569';
        ctx.fillRect(w * (0.56 + i * 0.08), h * (0.48 - i * 0.03), 14, 14 + i * 8);
      }
    } else if (ser === 'Star-RS') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#009a66';
      ctx.font = 'bold 40px -apple-system, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('wilo', w / 2, h * 0.26);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 20px -apple-system, Arial, sans-serif';
      ctx.fillText(spec.model, w / 2, h * 0.72);
      const spd = clamp(Math.round(Number(modeVal) || 3), 1, 3);
      if (spec.tezlik && spec.tezlik.length) {
        ctx.fillStyle = '#334155';
        ctx.font = 'bold 17px monospace';
        ctx.fillText('S' + spd + ': ' + spec.tezlik[spd - 1].p1 + ' W', w / 2, h * 0.83);
      }
    } else {
      // Yonos PICO & Yonos MAXO
      ctx.fillStyle = '#11151b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#18a86b';
      ctx.font = 'bold 30px -apple-system, Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('wilo', w * 0.12, h * 0.22);

      const hDisp = (spec.hMax * clamp(Number(modeVal) || 0.75, 0.25, 1.0)).toFixed(1);
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 70px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(hDisp, w * 0.46, h * 0.56);
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('m', w * 0.78, h * 0.52);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '18px monospace';
      ctx.fillText(spec.model, w / 2, h * 0.84);
    }
  }

  // ---------------------------------------------------------------------------
  // BLENDER MESH DEKODER (Int16 @ POS_SCALE=50000 / Int8 / Uint16)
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
        // Counter-flange disc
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

        // 4 M16 bolts + nuts connecting flange to counter-flange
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
        // Octagonal union nut (Nakidnoy gayka)
        const nut = new THREE.Mesh(
          new THREE.CylinderGeometry(nutR, nutR, 0.022, 8),
          nutMat
        );
        nut.rotation.x = Math.PI / 2;
        nut.position.z = dir * (halfL - 0.006);
        fGrp.add(nut);

        // Brass tailpiece + pipe stub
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
  // ASOSIY NASOS BUILDER + INTERAKTIV REJIMLAR + CUTAWAY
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
      mesh.receiveShadow = true;
      if (pname.startsWith('internal_')) {
        internalGrp.add(mesh);
      } else {
        bodyGrp.add(mesh);
      }
      meshRefs[pname] = mesh;
    }

    // Front sticker / live LED plane overlay (parallel to Y front face)
    let stickerTex = null;
    let stickerMat = null;
    const f = spec.factory;
    const targetFrontMesh = meshRefs.led_screen || meshRefs.nameplate;
    if (targetFrontMesh && typeof document !== 'undefined') {
      targetFrontMesh.updateMatrixWorld(true);
      const fBox = new THREE.Box3().setFromObject(targetFrontMesh);
      const fSz = new THREE.Vector3();
      const fCtr = new THREE.Vector3();
      fBox.getSize(fSz);
      fBox.getCenter(fCtr);
      const pw = Math.max(0.025, fSz.x * 0.84);
      const ph = Math.max(0.025, fSz.z * 0.84);
      stickerTex = makeCanvasTexture(THREE, 256, 256, (ctx, w, h) => drawFrontSticker(ctx, w, h, spec, modeVal));
      if (stickerTex) {
        stickerMat = new THREE.MeshBasicMaterial({ map: stickerTex, transparent: false });
        const planeG = new THREE.PlaneGeometry(pw, ph);
        // Basis maps: +X_local (right) -> -X_blender, +Y_local (top) -> +Z_blender, +Z_local (normal) -> +Y_blender
        planeG.applyMatrix4(new THREE.Matrix4().makeBasis(
          new THREE.Vector3(-1, 0, 0),
          new THREE.Vector3(0, 0, 1),
          new THREE.Vector3(0, 1, 0)
        ));
        const planeM = new THREE.Mesh(planeG, stickerMat);
        planeM.name = 'front_sticker';
        planeM.position.set(fCtr.x, fBox.max.y + 0.0005, fCtr.z);
        // Keep away from rotating knob on Yonos PICO / MAXO
        if (spec.seriya === 'Yonos PICO' || spec.seriya === 'Yonos MAXO') {
          planeM.position.y = fBox.max.y + 0.0003;
          planeM.scale.set(0.86, 1, 0.56);
          planeM.position.z = fCtr.z + ph * 0.14;
        }
        bodyGrp.add(planeM);
      }
    }

    // Pivot rotation setup for 3D rotary switch / green knob
    const rotMesh = meshRefs.speed_switch || meshRefs.green_knob;
    let applyKnobAngle = () => {};
    if (rotMesh) {
      rotMesh.updateMatrixWorld(true);
      const kb = new THREE.Box3().setFromObject(rotMesh);
      const piv = kb.getCenter(new THREE.Vector3());
      const axisDir = (spec.seriya === 'UPS')
        ? new THREE.Vector3(-1, 0, 0)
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
      if (stickerTex && stickerTex.image) {
        const ctx = stickerTex.image.getContext('2d');
        if (ctx) {
          drawFrontSticker(ctx, stickerTex.image.width, stickerTex.image.height, spec, modeVal);
          stickerTex.needsUpdate = true;
        }
      }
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
