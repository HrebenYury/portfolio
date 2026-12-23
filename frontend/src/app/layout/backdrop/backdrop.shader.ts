export const VERTEX = `
attribute vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }
`;

export const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time;
uniform float light;
uniform vec2 pointer;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1, 0)), f.x),
    mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x),
    f.y
  );
}

void main() {
  vec2 uv = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size;
  vec2 stretch = vec2(size.x / size.y, 1.0);
  vec2 p = uv * stretch;
  vec2 fromPointer = p - pointer * stretch;
  float near = exp(-dot(fromPointer, fromPointer) / 0.16);
  float t = time * 0.03;

  float angle = 0.45 + (pointer.x - 0.5) * 0.7;
  vec2 q = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * p;

  q -= fromPointer * near * 0.45;
  float s = q.y * 5.2 + (pointer.y - 0.5) * 1.6 - t * 2.0;
  s += (noise(q * vec2(1.3, 1.7) + vec2(t, -t)) - 0.5) * 4.2;
  s += (noise(q * 3.1 - t) - 0.5) * 0.7;

  float fold = 0.5 + 0.5 * sin(s + 0.7 * sin(s));
  float value = smoothstep(0.22, 0.95, fold);

  value *= 0.42 + 0.58 * near;
  value *= mix(0.34, 0.56, smoothstep(0.62, 0.36, uv.y)) * light;

  vec2 cell = gl_FragCoord.xy;
  float grain = (hash(cell) + hash(cell + 191.7)) * 0.5 - 0.5;
  value += grain * 0.2 * smoothstep(0.0, 0.22, value);

  gl_FragColor = vec4(vec3(max(value, 0.0) + 0.012), 1.0);
}
`;
