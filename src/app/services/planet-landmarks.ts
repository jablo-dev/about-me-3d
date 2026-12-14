export const LANDMARKS = [
  { id: 'coffee', longitude: -.55, latitude: .48 },
  { id: 'volcano', longitude: .48, latitude: -.24 },
  { id: 'server', longitude: 1.53, latitude: .38 },
  { id: 'crater', longitude: 2.58, latitude: -.35 },
  { id: 'production', longitude: 3.63, latitude: .55 },
  { id: 'debt', longitude: 4.68, latitude: -.28 },
] as const;

export const SCAN_SURFACE = `
uniform vec3 spots[SPOT_COUNT];
uniform float scanTime, spotScale;
uniform int scanIndex;

// Distances on the unit sphere keep each ripple attached to the terrain.
vec3 scanSurface(vec3 color, vec3 p) {
  for (int i = 0; i < SPOT_COUNT; i++) {
    float d = distance(p, spots[i]) / spotScale;
    if (d > .15) continue;
    bool chosen = i == scanIndex;
    float phase = fract(scanTime + float(i) * .38);
    float pulse = .5 + .5 * cos(6.283185 * phase);
    vec3 tint = chosen ? vec3(.32, 1., .73) : vec3(1., .79, .34);
    float radius = (chosen ? .032 : .023) + .006 * pulse;
    float wave = abs(d - mix(.034, .14, phase));
    float ripple = (1. - smoothstep(.001, .011, wave)) * (1. - phase);
    color += tint * (.68 * ripple + .22 * exp(-26. * d));
    color = mix(color, vec3(.01,.06,.12), .82 * (1. - smoothstep(radius, radius+.014, d)));
    color = mix(color, tint, (1. - smoothstep(radius-.006, radius+.003, d)) * (.72+.28*pulse));
  }
  return color;
}

`;
