precision highp float;

flat in vec4 ink;
flat in vec2 centerPx;
flat in float radiusPx;
out vec4 outputColor;

// Integral of a unit-area parabolic kernel. Integrating over each pixel keeps a
// small point's total brightness stable at fractional positions between pixels.
vec2 cumulative(vec2 value) {
  vec2 u = clamp(value, -1., 1.);
  return .5 + u * (.75 - .25 * u * u);
}

void main() {
  vec2 d = gl_FragCoord.xy - centerPx;
  vec2 coverage = cumulative((d + .5) / radiusPx) - cumulative((d - .5) / radiusPx);
  float opacity = 1.55 * radiusPx * radiusPx * coverage.x * coverage.y;
  outputColor = vec4(ink.rgb, ink.a * opacity);
}
