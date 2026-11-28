precision highp float;

uniform float weights[5], time, scatter, ratio, strength, pixelsPerUnit;
uniform vec2 scale, cursor;
in vec4 position, battery, solar, lattice, model;
out vec4 ink;

float hash(float value) {
  return fract(value * .1031 * fract(value * .0973 + .13) * 19.19);
}

void main() {
  float id = float(gl_VertexID);
  float grain = hash(mod(id, 6731.) + 1.);
  float phase = hash(mod(id, 8273.) + 39.);
  vec4 samplePoint = position * weights[0] + battery * weights[1] + solar * weights[2]
                   + lattice * weights[3] + model * weights[4];
  vec3 p = samplePoint.xyz;
  float angle = .23 * sin(time * .32);
  p.xz = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * p.xz;
  vec2 eddy = vec2(sin(19. * phase + 5. * p.y), cos(16. * grain + 5. * p.x));
  p.xy += scatter * eddy * (.09 + .27 * grain);

  vec3 gold = vec3(.98, .80, .53), pearl = vec3(.78, .89, .78), blue = vec3(.40, .75, .81);
  vec3 color = mix(gold, pearl, smoothstep(.09, .54, samplePoint.w));
  color = mix(color, blue, smoothstep(.46, .95, samplePoint.w));
  float alpha = (.25 + .57 * grain) * (1. - .36 * weights[4] * step(.6, model.w));
  float size = .73 + 1.45 * phase * phase;

  // The orbit traces and the sparse background use the same submission as the specimen.
  if (gl_VertexID % 37 == 0) {
    float a = 6.283 * phase;
    float r = 1.08 + .1 * floor(3. * grain);
    p.xy = mat2(.96, .28, -.28, .96) * vec2(r * cos(a), r * .58 * sin(a));
    alpha = .13 + .12 * grain;
    size = 1.;
    color = blue;
  } else if (gl_VertexID % 47 == 0) {
    p.xy = vec2(grain - .5, phase - .5) * 2.9;
    p.y += .015 * sin(time * .15 + phase * 8.);
    alpha = .22 + .38 * grain;
    size = 1. + 1.25 * phase;
  }

  vec2 delta = p.xy - cursor;
  float influence = (1. - smoothstep(2., 22., length(delta) * pixelsPerUnit)) * strength;
  vec2 radial = delta * inversesqrt(dot(delta, delta) + .0007);
  vec2 tangent = vec2(-radial.y, radial.x);
  p.xy += influence / pixelsPerUnit * (radial * (4. + 2. * phase) + tangent * (3. + 1.8 * sin(phase * 11. + time * 1.1)));

  ink = vec4(color * (.92 + .09 * p.z), alpha * (1. - .22 * scatter));
  gl_PointSize = ratio * size;
  gl_Position = vec4(p.xy * scale, 0., 1.);
}
