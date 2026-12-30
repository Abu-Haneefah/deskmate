export const MOTION = {
  ease: {
    paper: [0.22, 1, 0.36, 1] as const,
    state: [0.2, 0, 0, 1] as const,
    exit: [0.4, 0, 1, 1] as const,
    inkDraw: [0.65, 0, 0.35, 1] as const,
  },
  duration: {
    instant: 0.15,
    fast: 0.2,
    surface: 0.35,
    editorial: 0.65,
    logoIntro: 1.35,
    penStroke: 0.85,
  },
  spring: {
    soft: { type: "spring" as const, stiffness: 260, damping: 28, mass: 0.9 },
    snappy: { type: "spring" as const, stiffness: 380, damping: 32, mass: 0.8 },
  },
  viewport: {
    once: true,
    margin: "-60px",
  },
} as const;
