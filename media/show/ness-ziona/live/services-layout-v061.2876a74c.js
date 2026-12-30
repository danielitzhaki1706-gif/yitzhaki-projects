// Separate illustrative service fitout; Blender XY/local Z metres.
export const serviceLayout = {
  "version": "6.1",
  "classification": "illustrative service fitout",
  "sourceGeometryChanged": false,
  "levels": [
    {
      "id": "ground",
      "elevation": 0,
      "items": [
        {
          "kind": "liftCabin",
          "x": 18.97,
          "y": -12.59259,
          "z": 0,
          "rotation": 0,
          "w": 1.8,
          "d": 1.9,
          "h": 2.4,
          "room": "lift-north",
          "mode": "isolated-only",
          "fullBuildingAtGround": true,
          "doorSide": "+X"
        },
        {
          "kind": "liftCabin",
          "x": 18.97,
          "y": -15.097,
          "z": 0,
          "rotation": 0,
          "w": 1.8,
          "d": 1.9,
          "h": 2.4,
          "room": "lift-south",
          "mode": "isolated-only",
          "fullBuildingAtGround": true,
          "doorSide": "+X"
        },
        {
          "kind": "floorFinish",
          "x": 21.85,
          "y": -13.895,
          "z": 0.012,
          "rotation": 0,
          "w": 2.78,
          "d": 4.97,
          "h": 0.012,
          "room": "lift-lobby"
        },
        {
          "kind": "toilet",
          "x": 10.83,
          "y": -13.275,
          "z": 0,
          "rotation": 0,
          "w": 0.4,
          "d": 0.7,
          "h": 1.05,
          "room": "ground-wc"
        },
        {
          "kind": "basin",
          "x": 11.05,
          "y": -15.68,
          "z": 0,
          "rotation": 3.141592653589793,
          "w": 0.6,
          "d": 0.46,
          "h": 0.88,
          "room": "ground-wc"
        }
      ],
      "zones": [
        {
          "label": "מעליות ולובי קומתי",
          "point": [
            21.8,
            0.9,
            13.9
          ],
          "id": "ground-service-0",
          "text": "מעליות ולובי קומתי",
          "basis": "model; הצעת גמר ושירות"
        },
        {
          "label": "שירותים",
          "point": [
            11.2,
            0.9,
            14.4
          ],
          "id": "ground-service-1",
          "text": "שירותים",
          "basis": "model; הצעת גמר ושירות"
        }
      ]
    },
    {
      "id": "floor-1",
      "elevation": 6.09,
      "items": [
        {
          "kind": "liftCabin",
          "x": 18.97,
          "y": -12.59259,
          "z": 0,
          "rotation": 0,
          "w": 1.8,
          "d": 1.9,
          "h": 2.4,
          "room": "lift-north",
          "mode": "isolated-only",
          "fullBuildingAtGround": false,
          "doorSide": "+X"
        },
        {
          "kind": "liftCabin",
          "x": 18.97,
          "y": -15.097,
          "z": 0,
          "rotation": 0,
          "w": 1.8,
          "d": 1.9,
          "h": 2.4,
          "room": "lift-south",
          "mode": "isolated-only",
          "fullBuildingAtGround": false,
          "doorSide": "+X"
        },
        {
          "kind": "floorFinish",
          "x": 21.85,
          "y": -13.895,
          "z": 0.012,
          "rotation": 0,
          "w": 2.78,
          "d": 4.97,
          "h": 0.012,
          "room": "lift-lobby"
        },
        {
          "kind": "toilet",
          "x": 6.2,
          "y": -13.38,
          "z": 0,
          "rotation": 0,
          "w": 0.4,
          "d": 0.7,
          "h": 1.05,
          "room": "west-wc-south"
        },
        {
          "kind": "toilet",
          "x": 7.25,
          "y": -13.38,
          "z": 0,
          "rotation": 0,
          "w": 0.4,
          "d": 0.7,
          "h": 1.05,
          "room": "west-wc-south"
        },
        {
          "kind": "toilet",
          "x": 8.3,
          "y": -13.38,
          "z": 0,
          "rotation": 0,
          "w": 0.4,
          "d": 0.7,
          "h": 1.05,
          "room": "west-wc-south"
        },
        {
          "kind": "partition",
          "x": 6.72,
          "y": -13.82,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 1.65,
          "d": 0.06,
          "h": 2.05,
          "room": "west-wc-south"
        },
        {
          "kind": "partition",
          "x": 7.77,
          "y": -13.82,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 1.65,
          "d": 0.06,
          "h": 2.05,
          "room": "west-wc-south"
        },
        {
          "kind": "partition",
          "x": 6.2,
          "y": -14.48,
          "z": 0.1,
          "rotation": -0.5,
          "w": 0.72,
          "d": 0.035,
          "h": 1.92,
          "room": "west-wc-south",
          "part": "stall-door"
        },
        {
          "kind": "partition",
          "x": 7.25,
          "y": -14.48,
          "z": 0.1,
          "rotation": -0.5,
          "w": 0.72,
          "d": 0.035,
          "h": 1.92,
          "room": "west-wc-south",
          "part": "stall-door"
        },
        {
          "kind": "partition",
          "x": 8.3,
          "y": -14.48,
          "z": 0.1,
          "rotation": -0.5,
          "w": 0.72,
          "d": 0.035,
          "h": 1.92,
          "room": "west-wc-south",
          "part": "stall-door"
        },
        {
          "kind": "basin",
          "x": 6.15,
          "y": -16.25,
          "z": 0,
          "rotation": 3.141592653589793,
          "w": 0.65,
          "d": 0.45,
          "h": 0.88,
          "room": "west-wc-south"
        },
        {
          "kind": "basin",
          "x": 7.2,
          "y": -16.25,
          "z": 0,
          "rotation": 3.141592653589793,
          "w": 0.65,
          "d": 0.45,
          "h": 0.88,
          "room": "west-wc-south"
        },
        {
          "kind": "toilet",
          "x": 7.2,
          "y": -12.3,
          "z": 0,
          "rotation": 3.141592653589793,
          "w": 0.4,
          "d": 0.7,
          "h": 1.05,
          "room": "west-wc-north"
        },
        {
          "kind": "toilet",
          "x": 8.3,
          "y": -12.3,
          "z": 0,
          "rotation": 3.141592653589793,
          "w": 0.4,
          "d": 0.7,
          "h": 1.05,
          "room": "west-wc-north"
        },
        {
          "kind": "partition",
          "x": 6.66,
          "y": -11.88,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 1.65,
          "d": 0.06,
          "h": 2.05,
          "room": "west-wc-north"
        },
        {
          "kind": "partition",
          "x": 7.75,
          "y": -11.88,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 1.65,
          "d": 0.06,
          "h": 2.05,
          "room": "west-wc-north"
        },
        {
          "kind": "partition",
          "x": 7.2,
          "y": -11.12,
          "z": 0.1,
          "rotation": 0.5,
          "w": 0.72,
          "d": 0.035,
          "h": 1.92,
          "room": "west-wc-north",
          "part": "stall-door"
        },
        {
          "kind": "partition",
          "x": 8.3,
          "y": -11.12,
          "z": 0.1,
          "rotation": 0.5,
          "w": 0.72,
          "d": 0.035,
          "h": 1.92,
          "room": "west-wc-north",
          "part": "stall-door"
        },
        {
          "kind": "basin",
          "x": 6.15,
          "y": -9.25,
          "z": 0,
          "rotation": 0,
          "w": 0.65,
          "d": 0.45,
          "h": 0.88,
          "room": "west-wc-north"
        },
        {
          "kind": "basin",
          "x": 7.2,
          "y": -9.25,
          "z": 0,
          "rotation": 0,
          "w": 0.65,
          "d": 0.45,
          "h": 0.88,
          "room": "west-wc-north"
        },
        {
          "kind": "toilet",
          "x": 10.85,
          "y": -12.31,
          "z": 0,
          "rotation": 0,
          "w": 0.64,
          "d": 0.7,
          "h": 1.05,
          "room": "accessible-wc",
          "accessible": true
        },
        {
          "kind": "basin",
          "x": 10.68,
          "y": -13.52,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 0.48,
          "d": 0.4,
          "h": 0.82,
          "room": "accessible-wc",
          "accessible": true
        },
        {
          "kind": "shelf",
          "x": 8.55,
          "y": -6.5,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 2.0,
          "d": 0.42,
          "h": 1.85,
          "room": "archive-nw"
        },
        {
          "kind": "shelf",
          "x": 8.55,
          "y": -18.7,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 2.0,
          "d": 0.42,
          "h": 1.85,
          "room": "archive-sw"
        },
        {
          "kind": "shelf",
          "x": 29.75,
          "y": -10.7,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 2.0,
          "d": 0.42,
          "h": 1.85,
          "room": "archive-ne"
        },
        {
          "kind": "shelf",
          "x": 29.75,
          "y": -14.6,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 2.0,
          "d": 0.42,
          "h": 1.85,
          "room": "archive-se"
        }
      ],
      "zones": [
        {
          "label": "מעליות ולובי קומתי",
          "point": [
            21.8,
            0.9,
            13.9
          ],
          "id": "floor-1-service-0",
          "text": "מעליות ולובי קומתי",
          "basis": "model; הצעת גמר ושירות"
        },
        {
          "label": "שירותים",
          "point": [
            7.25,
            0.9,
            14.9
          ],
          "id": "floor-1-service-1",
          "text": "שירותים",
          "basis": "model; הצעת גמר ושירות"
        }
      ]
    },
    {
      "id": "floor-2",
      "elevation": 10.092,
      "items": [
        {
          "kind": "liftCabin",
          "x": 18.97,
          "y": -12.59259,
          "z": 0,
          "rotation": 0,
          "w": 1.8,
          "d": 1.9,
          "h": 2.4,
          "room": "lift-north",
          "mode": "isolated-only",
          "fullBuildingAtGround": false,
          "doorSide": "+X"
        },
        {
          "kind": "liftCabin",
          "x": 18.97,
          "y": -15.097,
          "z": 0,
          "rotation": 0,
          "w": 1.8,
          "d": 1.9,
          "h": 2.4,
          "room": "lift-south",
          "mode": "isolated-only",
          "fullBuildingAtGround": false,
          "doorSide": "+X"
        },
        {
          "kind": "floorFinish",
          "x": 21.85,
          "y": -13.895,
          "z": 0.012,
          "rotation": 0,
          "w": 2.78,
          "d": 4.97,
          "h": 0.012,
          "room": "lift-lobby"
        },
        {
          "kind": "toilet",
          "x": 6.2,
          "y": -13.38,
          "z": 0,
          "rotation": 0,
          "w": 0.4,
          "d": 0.7,
          "h": 1.05,
          "room": "west-wc-south"
        },
        {
          "kind": "toilet",
          "x": 7.25,
          "y": -13.38,
          "z": 0,
          "rotation": 0,
          "w": 0.4,
          "d": 0.7,
          "h": 1.05,
          "room": "west-wc-south"
        },
        {
          "kind": "toilet",
          "x": 8.3,
          "y": -13.38,
          "z": 0,
          "rotation": 0,
          "w": 0.4,
          "d": 0.7,
          "h": 1.05,
          "room": "west-wc-south"
        },
        {
          "kind": "partition",
          "x": 6.72,
          "y": -13.82,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 1.65,
          "d": 0.06,
          "h": 2.05,
          "room": "west-wc-south"
        },
        {
          "kind": "partition",
          "x": 7.77,
          "y": -13.82,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 1.65,
          "d": 0.06,
          "h": 2.05,
          "room": "west-wc-south"
        },
        {
          "kind": "partition",
          "x": 6.2,
          "y": -14.48,
          "z": 0.1,
          "rotation": -0.5,
          "w": 0.72,
          "d": 0.035,
          "h": 1.92,
          "room": "west-wc-south",
          "part": "stall-door"
        },
        {
          "kind": "partition",
          "x": 7.25,
          "y": -14.48,
          "z": 0.1,
          "rotation": -0.5,
          "w": 0.72,
          "d": 0.035,
          "h": 1.92,
          "room": "west-wc-south",
          "part": "stall-door"
        },
        {
          "kind": "partition",
          "x": 8.3,
          "y": -14.48,
          "z": 0.1,
          "rotation": -0.5,
          "w": 0.72,
          "d": 0.035,
          "h": 1.92,
          "room": "west-wc-south",
          "part": "stall-door"
        },
        {
          "kind": "basin",
          "x": 6.15,
          "y": -16.25,
          "z": 0,
          "rotation": 3.141592653589793,
          "w": 0.65,
          "d": 0.45,
          "h": 0.88,
          "room": "west-wc-south"
        },
        {
          "kind": "basin",
          "x": 7.2,
          "y": -16.25,
          "z": 0,
          "rotation": 3.141592653589793,
          "w": 0.65,
          "d": 0.45,
          "h": 0.88,
          "room": "west-wc-south"
        },
        {
          "kind": "toilet",
          "x": 7.2,
          "y": -12.3,
          "z": 0,
          "rotation": 3.141592653589793,
          "w": 0.4,
          "d": 0.7,
          "h": 1.05,
          "room": "west-wc-north"
        },
        {
          "kind": "toilet",
          "x": 8.3,
          "y": -12.3,
          "z": 0,
          "rotation": 3.141592653589793,
          "w": 0.4,
          "d": 0.7,
          "h": 1.05,
          "room": "west-wc-north"
        },
        {
          "kind": "partition",
          "x": 6.66,
          "y": -11.88,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 1.65,
          "d": 0.06,
          "h": 2.05,
          "room": "west-wc-north"
        },
        {
          "kind": "partition",
          "x": 7.75,
          "y": -11.88,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 1.65,
          "d": 0.06,
          "h": 2.05,
          "room": "west-wc-north"
        },
        {
          "kind": "partition",
          "x": 7.2,
          "y": -11.12,
          "z": 0.1,
          "rotation": 0.5,
          "w": 0.72,
          "d": 0.035,
          "h": 1.92,
          "room": "west-wc-north",
          "part": "stall-door"
        },
        {
          "kind": "partition",
          "x": 8.3,
          "y": -11.12,
          "z": 0.1,
          "rotation": 0.5,
          "w": 0.72,
          "d": 0.035,
          "h": 1.92,
          "room": "west-wc-north",
          "part": "stall-door"
        },
        {
          "kind": "basin",
          "x": 6.15,
          "y": -9.25,
          "z": 0,
          "rotation": 0,
          "w": 0.65,
          "d": 0.45,
          "h": 0.88,
          "room": "west-wc-north"
        },
        {
          "kind": "basin",
          "x": 7.2,
          "y": -9.25,
          "z": 0,
          "rotation": 0,
          "w": 0.65,
          "d": 0.45,
          "h": 0.88,
          "room": "west-wc-north"
        },
        {
          "kind": "toilet",
          "x": 10.85,
          "y": -12.31,
          "z": 0,
          "rotation": 0,
          "w": 0.64,
          "d": 0.7,
          "h": 1.05,
          "room": "accessible-wc",
          "accessible": true
        },
        {
          "kind": "basin",
          "x": 10.68,
          "y": -13.52,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 0.48,
          "d": 0.4,
          "h": 0.82,
          "room": "accessible-wc",
          "accessible": true
        },
        {
          "kind": "shelf",
          "x": 8.55,
          "y": -6.5,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 2.0,
          "d": 0.42,
          "h": 1.85,
          "room": "archive-nw"
        },
        {
          "kind": "shelf",
          "x": 8.55,
          "y": -18.7,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 2.0,
          "d": 0.42,
          "h": 1.85,
          "room": "archive-sw"
        },
        {
          "kind": "shelf",
          "x": 29.75,
          "y": -10.7,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 2.0,
          "d": 0.42,
          "h": 1.85,
          "room": "archive-ne"
        },
        {
          "kind": "shelf",
          "x": 29.75,
          "y": -14.6,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 2.0,
          "d": 0.42,
          "h": 1.85,
          "room": "archive-se"
        }
      ],
      "zones": [
        {
          "label": "מעליות ולובי קומתי",
          "point": [
            21.8,
            0.9,
            13.9
          ],
          "id": "floor-2-service-0",
          "text": "מעליות ולובי קומתי",
          "basis": "model; הצעת גמר ושירות"
        },
        {
          "label": "שירותים",
          "point": [
            7.25,
            0.9,
            14.9
          ],
          "id": "floor-2-service-1",
          "text": "שירותים",
          "basis": "model; הצעת גמר ושירות"
        }
      ]
    },
    {
      "id": "floor-3",
      "elevation": 14.094,
      "items": [
        {
          "kind": "liftCabin",
          "x": 18.97,
          "y": -12.59259,
          "z": 0,
          "rotation": 0,
          "w": 1.8,
          "d": 1.9,
          "h": 2.4,
          "room": "lift-north",
          "mode": "isolated-only",
          "fullBuildingAtGround": false,
          "doorSide": "+X"
        },
        {
          "kind": "liftCabin",
          "x": 18.97,
          "y": -15.097,
          "z": 0,
          "rotation": 0,
          "w": 1.8,
          "d": 1.9,
          "h": 2.4,
          "room": "lift-south",
          "mode": "isolated-only",
          "fullBuildingAtGround": false,
          "doorSide": "+X"
        },
        {
          "kind": "floorFinish",
          "x": 21.85,
          "y": -13.895,
          "z": 0.012,
          "rotation": 0,
          "w": 2.78,
          "d": 4.97,
          "h": 0.012,
          "room": "lift-lobby"
        },
        {
          "kind": "toilet",
          "x": 6.2,
          "y": -13.38,
          "z": 0,
          "rotation": 0,
          "w": 0.4,
          "d": 0.7,
          "h": 1.05,
          "room": "west-wc-south"
        },
        {
          "kind": "toilet",
          "x": 7.25,
          "y": -13.38,
          "z": 0,
          "rotation": 0,
          "w": 0.4,
          "d": 0.7,
          "h": 1.05,
          "room": "west-wc-south"
        },
        {
          "kind": "toilet",
          "x": 8.3,
          "y": -13.38,
          "z": 0,
          "rotation": 0,
          "w": 0.4,
          "d": 0.7,
          "h": 1.05,
          "room": "west-wc-south"
        },
        {
          "kind": "partition",
          "x": 6.72,
          "y": -13.82,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 1.65,
          "d": 0.06,
          "h": 2.05,
          "room": "west-wc-south"
        },
        {
          "kind": "partition",
          "x": 7.77,
          "y": -13.82,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 1.65,
          "d": 0.06,
          "h": 2.05,
          "room": "west-wc-south"
        },
        {
          "kind": "partition",
          "x": 6.2,
          "y": -14.48,
          "z": 0.1,
          "rotation": -0.5,
          "w": 0.72,
          "d": 0.035,
          "h": 1.92,
          "room": "west-wc-south",
          "part": "stall-door"
        },
        {
          "kind": "partition",
          "x": 7.25,
          "y": -14.48,
          "z": 0.1,
          "rotation": -0.5,
          "w": 0.72,
          "d": 0.035,
          "h": 1.92,
          "room": "west-wc-south",
          "part": "stall-door"
        },
        {
          "kind": "partition",
          "x": 8.3,
          "y": -14.48,
          "z": 0.1,
          "rotation": -0.5,
          "w": 0.72,
          "d": 0.035,
          "h": 1.92,
          "room": "west-wc-south",
          "part": "stall-door"
        },
        {
          "kind": "basin",
          "x": 6.15,
          "y": -16.25,
          "z": 0,
          "rotation": 3.141592653589793,
          "w": 0.65,
          "d": 0.45,
          "h": 0.88,
          "room": "west-wc-south"
        },
        {
          "kind": "basin",
          "x": 7.2,
          "y": -16.25,
          "z": 0,
          "rotation": 3.141592653589793,
          "w": 0.65,
          "d": 0.45,
          "h": 0.88,
          "room": "west-wc-south"
        },
        {
          "kind": "toilet",
          "x": 7.2,
          "y": -12.3,
          "z": 0,
          "rotation": 3.141592653589793,
          "w": 0.4,
          "d": 0.7,
          "h": 1.05,
          "room": "west-wc-north"
        },
        {
          "kind": "toilet",
          "x": 8.3,
          "y": -12.3,
          "z": 0,
          "rotation": 3.141592653589793,
          "w": 0.4,
          "d": 0.7,
          "h": 1.05,
          "room": "west-wc-north"
        },
        {
          "kind": "partition",
          "x": 6.66,
          "y": -11.88,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 1.65,
          "d": 0.06,
          "h": 2.05,
          "room": "west-wc-north"
        },
        {
          "kind": "partition",
          "x": 7.75,
          "y": -11.88,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 1.65,
          "d": 0.06,
          "h": 2.05,
          "room": "west-wc-north"
        },
        {
          "kind": "partition",
          "x": 7.2,
          "y": -11.12,
          "z": 0.1,
          "rotation": 0.5,
          "w": 0.72,
          "d": 0.035,
          "h": 1.92,
          "room": "west-wc-north",
          "part": "stall-door"
        },
        {
          "kind": "partition",
          "x": 8.3,
          "y": -11.12,
          "z": 0.1,
          "rotation": 0.5,
          "w": 0.72,
          "d": 0.035,
          "h": 1.92,
          "room": "west-wc-north",
          "part": "stall-door"
        },
        {
          "kind": "basin",
          "x": 6.15,
          "y": -9.25,
          "z": 0,
          "rotation": 0,
          "w": 0.65,
          "d": 0.45,
          "h": 0.88,
          "room": "west-wc-north"
        },
        {
          "kind": "basin",
          "x": 7.2,
          "y": -9.25,
          "z": 0,
          "rotation": 0,
          "w": 0.65,
          "d": 0.45,
          "h": 0.88,
          "room": "west-wc-north"
        },
        {
          "kind": "toilet",
          "x": 10.85,
          "y": -12.31,
          "z": 0,
          "rotation": 0,
          "w": 0.64,
          "d": 0.7,
          "h": 1.05,
          "room": "accessible-wc",
          "accessible": true
        },
        {
          "kind": "basin",
          "x": 10.68,
          "y": -13.52,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 0.48,
          "d": 0.4,
          "h": 0.82,
          "room": "accessible-wc",
          "accessible": true
        },
        {
          "kind": "shelf",
          "x": 8.55,
          "y": -6.5,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 2.0,
          "d": 0.42,
          "h": 1.85,
          "room": "archive-nw"
        },
        {
          "kind": "shelf",
          "x": 8.55,
          "y": -18.7,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 2.0,
          "d": 0.42,
          "h": 1.85,
          "room": "archive-sw"
        },
        {
          "kind": "shelf",
          "x": 29.75,
          "y": -10.7,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 2.0,
          "d": 0.42,
          "h": 1.85,
          "room": "archive-ne"
        },
        {
          "kind": "shelf",
          "x": 29.75,
          "y": -14.6,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 2.0,
          "d": 0.42,
          "h": 1.85,
          "room": "archive-se"
        }
      ],
      "zones": [
        {
          "label": "מעליות ולובי קומתי",
          "point": [
            21.8,
            0.9,
            13.9
          ],
          "id": "floor-3-service-0",
          "text": "מעליות ולובי קומתי",
          "basis": "model; הצעת גמר ושירות"
        },
        {
          "label": "שירותים",
          "point": [
            7.25,
            0.9,
            14.9
          ],
          "id": "floor-3-service-1",
          "text": "שירותים",
          "basis": "model; הצעת גמר ושירות"
        }
      ]
    },
    {
      "id": "floor-5",
      "elevation": 23.49,
      "items": [
        {
          "kind": "liftCabin",
          "x": 18.97,
          "y": -12.59259,
          "z": 0,
          "rotation": 0,
          "w": 1.8,
          "d": 1.9,
          "h": 2.4,
          "room": "lift-north",
          "mode": "isolated-only",
          "fullBuildingAtGround": false,
          "doorSide": "+X"
        },
        {
          "kind": "liftCabin",
          "x": 18.97,
          "y": -15.097,
          "z": 0,
          "rotation": 0,
          "w": 1.8,
          "d": 1.9,
          "h": 2.4,
          "room": "lift-south",
          "mode": "isolated-only",
          "fullBuildingAtGround": false,
          "doorSide": "+X"
        },
        {
          "kind": "floorFinish",
          "x": 21.85,
          "y": -13.895,
          "z": 0.012,
          "rotation": 0,
          "w": 2.78,
          "d": 4.97,
          "h": 0.012,
          "room": "lift-lobby"
        },
        {
          "kind": "toilet",
          "x": 6.2,
          "y": -13.38,
          "z": 0,
          "rotation": 0,
          "w": 0.4,
          "d": 0.7,
          "h": 1.05,
          "room": "west-wc-south"
        },
        {
          "kind": "toilet",
          "x": 7.25,
          "y": -13.38,
          "z": 0,
          "rotation": 0,
          "w": 0.4,
          "d": 0.7,
          "h": 1.05,
          "room": "west-wc-south"
        },
        {
          "kind": "toilet",
          "x": 8.3,
          "y": -13.38,
          "z": 0,
          "rotation": 0,
          "w": 0.4,
          "d": 0.7,
          "h": 1.05,
          "room": "west-wc-south"
        },
        {
          "kind": "partition",
          "x": 6.72,
          "y": -13.82,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 1.65,
          "d": 0.06,
          "h": 2.05,
          "room": "west-wc-south"
        },
        {
          "kind": "partition",
          "x": 7.77,
          "y": -13.82,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 1.65,
          "d": 0.06,
          "h": 2.05,
          "room": "west-wc-south"
        },
        {
          "kind": "partition",
          "x": 6.2,
          "y": -14.48,
          "z": 0.1,
          "rotation": -0.5,
          "w": 0.72,
          "d": 0.035,
          "h": 1.92,
          "room": "west-wc-south",
          "part": "stall-door"
        },
        {
          "kind": "partition",
          "x": 7.25,
          "y": -14.48,
          "z": 0.1,
          "rotation": -0.5,
          "w": 0.72,
          "d": 0.035,
          "h": 1.92,
          "room": "west-wc-south",
          "part": "stall-door"
        },
        {
          "kind": "partition",
          "x": 8.3,
          "y": -14.48,
          "z": 0.1,
          "rotation": -0.5,
          "w": 0.72,
          "d": 0.035,
          "h": 1.92,
          "room": "west-wc-south",
          "part": "stall-door"
        },
        {
          "kind": "basin",
          "x": 6.15,
          "y": -16.25,
          "z": 0,
          "rotation": 3.141592653589793,
          "w": 0.65,
          "d": 0.45,
          "h": 0.88,
          "room": "west-wc-south"
        },
        {
          "kind": "basin",
          "x": 7.2,
          "y": -16.25,
          "z": 0,
          "rotation": 3.141592653589793,
          "w": 0.65,
          "d": 0.45,
          "h": 0.88,
          "room": "west-wc-south"
        },
        {
          "kind": "toilet",
          "x": 10.85,
          "y": -12.31,
          "z": 0,
          "rotation": 0,
          "w": 0.64,
          "d": 0.7,
          "h": 1.05,
          "room": "accessible-wc",
          "accessible": true
        },
        {
          "kind": "basin",
          "x": 10.68,
          "y": -13.52,
          "z": 0,
          "rotation": 1.5707963267948966,
          "w": 0.48,
          "d": 0.4,
          "h": 0.82,
          "room": "accessible-wc",
          "accessible": true
        }
      ],
      "zones": [
        {
          "label": "מעליות ולובי קומתי",
          "point": [
            21.8,
            0.9,
            13.9
          ],
          "id": "floor-5-service-0",
          "text": "מעליות ולובי קומתי",
          "basis": "model; הצעת גמר ושירות"
        },
        {
          "label": "שירותים",
          "point": [
            7.25,
            0.9,
            14.9
          ],
          "id": "floor-5-service-1",
          "text": "שירותים",
          "basis": "model; הצעת גמר ושירות"
        }
      ]
    },
    {
      "id": "basement-1",
      "elevation": -6.792,
      "items": [
        {
          "kind": "liftCabin",
          "x": 18.97,
          "y": -12.59259,
          "z": -0.008000000000000007,
          "rotation": 0,
          "w": 1.8,
          "d": 1.9,
          "h": 2.4,
          "mode": "isolated-only",
          "fullBuildingAtGround": false,
          "doorSide": "+X",
          "room": "lift-shaft"
        },
        {
          "kind": "liftCabin",
          "x": 18.97,
          "y": -15.097,
          "z": -0.008000000000000007,
          "rotation": 0,
          "w": 1.8,
          "d": 1.9,
          "h": 2.4,
          "mode": "isolated-only",
          "fullBuildingAtGround": false,
          "doorSide": "+X",
          "room": "lift-shaft"
        },
        {
          "kind": "floorFinish",
          "x": 22.0,
          "y": -13.875,
          "z": 0.003999999999999993,
          "rotation": 0,
          "w": 2.9800000000000013,
          "d": 5.330000000000001,
          "h": 0.012,
          "room": "lift-lobby"
        }
      ],
      "zones": [
        {
          "id": "basement-1-lifts",
          "text": "מעליות ולובי החניון",
          "label": "מעליות ולובי החניון",
          "point": [
            22,
            0.892,
            13.9
          ],
          "basis": "model; הצעת גמר"
        }
      ]
    },
    {
      "id": "basement-2",
      "elevation": -9.75,
      "items": [
        {
          "kind": "liftCabin",
          "x": 18.97,
          "y": -12.59259,
          "z": -0.05000000000000071,
          "rotation": 0,
          "w": 1.8,
          "d": 1.9,
          "h": 2.4,
          "mode": "isolated-only",
          "fullBuildingAtGround": false,
          "doorSide": "+X",
          "room": "lift-shaft"
        },
        {
          "kind": "liftCabin",
          "x": 18.97,
          "y": -15.097,
          "z": -0.05000000000000071,
          "rotation": 0,
          "w": 1.8,
          "d": 1.9,
          "h": 2.4,
          "mode": "isolated-only",
          "fullBuildingAtGround": false,
          "doorSide": "+X",
          "room": "lift-shaft"
        },
        {
          "kind": "floorFinish",
          "x": 22.0,
          "y": -13.875,
          "z": -0.038000000000000714,
          "rotation": 0,
          "w": 2.9800000000000013,
          "d": 5.330000000000001,
          "h": 0.012,
          "room": "lift-lobby"
        }
      ],
      "zones": [
        {
          "id": "basement-2-lifts",
          "text": "מעליות ולובי החניון",
          "label": "מעליות ולובי החניון",
          "point": [
            22,
            0.8499999999999993,
            13.9
          ],
          "basis": "model; הצעת גמר"
        }
      ]
    },
    {
      "id": "basement-3",
      "elevation": -12.75,
      "items": [
        {
          "kind": "liftCabin",
          "x": 18.97,
          "y": -12.59259,
          "z": -0.4299999999999997,
          "rotation": 0,
          "w": 1.8,
          "d": 1.9,
          "h": 2.4,
          "mode": "isolated-only",
          "fullBuildingAtGround": false,
          "doorSide": "+X",
          "room": "lift-shaft"
        },
        {
          "kind": "liftCabin",
          "x": 18.97,
          "y": -15.097,
          "z": -0.4299999999999997,
          "rotation": 0,
          "w": 1.8,
          "d": 1.9,
          "h": 2.4,
          "mode": "isolated-only",
          "fullBuildingAtGround": false,
          "doorSide": "+X",
          "room": "lift-shaft"
        },
        {
          "kind": "floorFinish",
          "x": 22.0,
          "y": -13.875,
          "z": -0.4179999999999997,
          "rotation": 0,
          "w": 2.9800000000000013,
          "d": 5.330000000000001,
          "h": 0.012,
          "room": "lift-lobby"
        }
      ],
      "zones": [
        {
          "id": "basement-3-lifts",
          "text": "מעליות ולובי החניון",
          "label": "מעליות ולובי החניון",
          "point": [
            22,
            0.4700000000000003,
            13.9
          ],
          "basis": "model; הצעת גמר"
        }
      ]
    }
  ],
  "corrections": [
    {
      "levelId": "floor-1",
      "wallId": "wc_outer",
      "source": "model",
      "threeBox": [
        [
          8.87,
          6.08,
          9.617989762455908
        ],
        [
          9.09,
          8.19,
          10.621164451747134
        ]
      ],
      "width": 1.003175,
      "height": 2.1,
      "ends_m": [
        [
          8.97707,
          -9.617989762455908
        ],
        [
          8.97707,
          -10.621164451747134
        ]
      ],
      "classification": "source-derived missing opening correction"
    },
    {
      "levelId": "floor-2",
      "wallId": "wc_outer",
      "source": "model",
      "threeBox": [
        [
          8.87,
          10.082,
          9.617990968088623
        ],
        [
          9.09,
          12.192,
          10.616930872464726
        ]
      ],
      "width": 0.99894,
      "height": 2.1,
      "ends_m": [
        [
          8.97707,
          -9.617990968088623
        ],
        [
          8.97707,
          -10.616930872464726
        ]
      ],
      "classification": "source-derived missing opening correction"
    },
    {
      "levelId": "floor-3",
      "wallId": "wc_outer",
      "source": "model",
      "threeBox": [
        [
          8.87,
          14.084,
          9.617990968088623
        ],
        [
          9.09,
          16.194,
          10.616930872464726
        ]
      ],
      "width": 0.99894,
      "height": 2.1,
      "ends_m": [
        [
          8.97707,
          -9.617990968088623
        ],
        [
          8.97707,
          -10.616930872464726
        ]
      ],
      "classification": "source-derived missing opening correction"
    }
  ]
};
