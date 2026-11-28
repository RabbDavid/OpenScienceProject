precision highp float;

uniform float weights[5], time, scatter, ratio, strength, pixelsPerUnit;
uniform vec2 scale, cursor, wake, viewport;
uniform mat4 viewRotation;
in vec4 position, battery, solar, lattice, model;
flat out vec4 ink;
flat out vec2 centerPx;
flat out float radiusPx;

float hash(float value) {
  return fract(value * .1031 * fract(value * .0973 + .13) * 19.19);
}

mat2 turn(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, s, -s, c);
}

void main() {
  float id = float(gl_VertexID);
  float grain = hash(mod(id, 6731.) + 1.);
  float phase = hash(mod(id, 8273.) + 39.);
  vec3 galaxy = position.xyz;
  if (weights[0] > 0.) {
    // Orbit in the galaxy's own disk before inclining it toward the observer.
    float spin = .086 * time + .37 * sin(.23 * time - 2.8 * length(galaxy.xy));
    galaxy.xy = turn(spin) * galaxy.xy;
    galaxy.yz = mat2(.50, .866, -.866, .50) * galaxy.yz;
    galaxy.xy = turn(.34) * galaxy.xy;
  }
  vec4 w = vec4(weights[0], weights[1], weights[2], weights[3]);
  float modelWeight = weights[4];
  if (scatter > .0001) {
    // Offset the handover across broad spatial bands. Neighboring grains leave
    // together, so the outgoing edges can coexist with the arriving form.
    float band = 3.6 * position.x - 3.1 * position.y + .5 * sin(5. * position.y) + .22 * phase;
    vec2 wave = vec2(cos(band), sin(band));
    w *= 1. + .84 * (wave.x * vec4(1., -.809, .309, .309)
                  + wave.y * vec4(0., .588, -.951, .951));
    modelWeight *= 1. + .84 * dot(wave, vec2(-.809, -.588));
    float sum = dot(w, vec4(1.)) + modelWeight;
    w /= sum;
    modelWeight /= sum;
  }
  vec4 modelSample = vec4(model.xyz, model.w < 0. ? .18 : model.w);
  vec4 cellSample = vec4(battery.xyz, battery.w < 0. ? .71 : battery.w);
  vec4 samplePoint = vec4(galaxy, position.w) * w.x + cellSample * w.y
                   + solar * w.z + lattice * w.w + modelSample * modelWeight;
  // Allow for the projected corners of the taller lattice and transformer at oblique angles.
  float framing = dot(vec4(weights[0], weights[1], weights[2], weights[3]), vec4(.91, .97, .94, .84)) + .81 * weights[4];
  vec3 p = samplePoint.xyz * framing;
  // Carry related particles along curved paths while the two shapes interpenetrate.
  if (scatter > .0001) {
    float curl = scatter * (.40 + .42 * sin(p.y * 3.8));
    p.xz = turn(curl) * p.xz;
    float loose = .025 + .23 * smoothstep(.77, .99, phase);
    p.xy += scatter * (vec2(.13 * sin(4. * p.y), .12 * cos(3. * p.x))
           + loose * vec2(sin(6.283 * grain), cos(6.283 * grain)));
    p.z += scatter * (loose * (2. * grain - 1.) + .21 * sin(5. * p.y));
  }

  vec3 gold = vec3(.98, .80, .53), pearl = vec3(.78, .89, .78), blue = vec3(.40, .75, .81);
  vec3 color = mix(gold, pearl, smoothstep(.09, .54, samplePoint.w));
  color = mix(color, blue, smoothstep(.46, .95, samplePoint.w));
  float copper = w.y * (1. - smoothstep(.18, .29, abs(battery.w)));
  color = mix(color, vec3(.99, .64, .37), copper);
  float alpha = (.28 + .50 * grain) * (1. - .42 * modelWeight * smoothstep(.65, .92, model.w));
  if (battery.w < 0.) alpha *= 1. - w.y * (.70 + .26 * battery.w);
  float radius = .75 + .57 * phase * phase;
  if (modelWeight > 0. && model.w < 0.) {
    float distanceAlong = (-model.w - .02) / .96;
    float distanceToPulse = abs(fract(distanceAlong - time * .26 + .5) - .5);
    float signal = modelWeight * (1. - smoothstep(.018, .11, distanceToPulse));
    color = mix(color, vec3(1., .94, .74), signal);
    radius += .55 * signal;
  }

  if (gl_VertexID % 37 == 0) {
    float a = 6.283 * phase + .048 * time;
    float r = 1.05 + .085 * floor(3. * grain);
    p = vec3(r * cos(a), r * .54 * sin(a), r * .65 * sin(a));
    p.xy = turn(.30) * p.xy;
    alpha = .12 + .11 * grain;
    radius = .75;
    color = blue;
  } else if (gl_VertexID % 47 == 0) {
    p = vec3((grain - .5) * 3.4, (phase - .5) * 2.8, .9 * sin(17. * phase));
    p.y += .035 * sin(time * .25 + phase * 8.);
    alpha = .18 + .22 * grain;
    radius = .75 + .38 * phase;
  } else if (gl_VertexID % 17 == 0) {
    float a = time * .41 + phase * 6.283;
    p += (.045 + .10 * grain) * vec3(cos(a), sin(a + p.x), cos(a + p.y));
    alpha *= .55;
  }

  vec3 eye = mat3(viewRotation) * p;
  float perspective = 4.2 / (4.2 - eye.z);
  vec2 projected = eye.xy * perspective;
  // Keep local displacement in CSS pixels, independently of the camera orbit.
  vec2 delta = projected - cursor;
  // The short wake points opposite the last stroke. It shrinks to a single
  // point when the mouse rests and never needs a particle simulation texture.
  float along = clamp(-dot(delta, wake) / max(dot(wake, wake), .000001), 0., 1.);
  vec2 normal = delta + along * wake;
  float influence = (1. - smoothstep(2., 22., length(normal) * pixelsPerUnit))
                  * (1. - .75 * along) * strength;
  vec2 radial = normal * inversesqrt(dot(normal, normal) + .00025);
  projected += influence / pixelsPerUnit * (radial * (4. + 2. * phase)
             + vec2(-radial.y, radial.x) * (3. + 1.8 * sin(phase * 11. + time * 1.1)));
  projected += .36 * influence * wake;

  vec2 clip = projected * scale;
  gl_Position = vec4(clip, 0., 1.);
  centerPx = (.5 * clip + .5) * viewport;
  radiusPx = max(.84, radius * ratio * perspective);
  // Padding lets edge pixels receive partial coverage as the center crosses the pixel grid.
  gl_PointSize = ceil(2. * radiusPx + 2.);
  float relief = (.65 * w.w + .29 * w.y) * (1. - smoothstep(-.62, .38, eye.z));
  ink = vec4(color * (.94 + .12 * eye.z - .16 * relief), alpha * (1. - .69 * relief));
}
