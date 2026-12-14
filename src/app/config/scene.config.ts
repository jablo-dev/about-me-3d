export const SCENE_CONFIG = {
  ORBIT_CENTER: { x: 3, y: 0, z: 0 },
  DEFAULT_ROT_SPEED: 0.001,

  CAMERA: {
    FOV: 55,
    NEAR: 0.1,
    FAR: 400,
    POSITION: { x: 0, y: 0, z: 28 },
  },

  SPACE_CAMERA: {
    FOV: 50,
    NEAR: 0.1,
    FAR: 500,
    POSITION: { x: 0, y: 3, z: 22 },
  },

  STAR_FIELD: {
    COUNT: 6000,
    MIN_RADIUS: 80,
    MAX_RADIUS: 200,
    SIZE_MULTIPLIER: 0.55,
  },

  PLANET: {
    RADIUS: 4.5,
    SEGMENTS: 64,
  },

  ATMOSPHERE: {
    RADIUS: 4.85,
  },

  MOON: {
    ORBIT_RADIUS: 8.5,
    ORBIT_TILT: 0.57,
    BASE_SPEED: 0.15,
    BOOST_MULTIPLIER: 24,
    BOOST_DURATION: 4,
    BOOST_ACCELERATION_TIME: 1.2,
    BOOST_DECELERATION_TIME: 1.6,
  },

  LIGHTING: {
    SUN: {
      COLOR: 0xffeedd,
      INTENSITY: 2.5,
      POSITION: { x: -18, y: 12, z: 9 },
    },
    AMBIENT: {
      COLOR: 0x15253a,
      INTENSITY: 1.2,
    },
    FILL: {
      COLOR: 0x6b98bc,
      INTENSITY: 0.24,
      POSITION: { x: 8, y: 5, z: 14 },
    },
  },
};
