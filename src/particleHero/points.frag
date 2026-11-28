precision mediump float;

in vec4 ink;
out vec4 outputColor;

void main() {
  vec2 uv = gl_PointCoord * 2. - 1.;
  float coverage = 1. - smoothstep(.15, 1., dot(uv, uv));
  outputColor = vec4(ink.rgb, ink.a * coverage);
}
