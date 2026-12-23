export const SCAN_VERTEX_SHADER = `
  attribute vec2 a_position;
  attribute vec2 a_destinationUv;
  varying vec2 v_destinationUv;

  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
    v_destinationUv = a_destinationUv;
  }
`;

export const SCAN_FRAGMENT_SHADER = `
  precision highp float;

  uniform sampler2D u_image;
  uniform mat3 u_homography;
  uniform vec2 u_outputSize;
  uniform vec2 u_sourceSize;
  uniform vec2 u_texel;
  uniform float u_enhancement;
  uniform int u_mode;
  varying vec2 v_destinationUv;

  float luminanceAt(vec2 uv) {
    vec3 color = texture2D(u_image, clamp(uv, 0.0, 1.0)).rgb;
    return dot(color, vec3(0.299, 0.587, 0.114));
  }

  void main() {
    vec2 destination = v_destinationUv * (u_outputSize - vec2(1.0));
    vec3 projected = u_homography * vec3(destination, 1.0);
    vec2 sourcePixel = projected.xy / projected.z;
    vec2 sourceUv = vec2(
      sourcePixel.x / (u_sourceSize.x - 1.0),
      1.0 - sourcePixel.y / (u_sourceSize.y - 1.0)
    );
    vec3 color = texture2D(u_image, clamp(sourceUv, 0.0, 1.0)).rgb;
    float gray = dot(color, vec3(0.299, 0.587, 0.114));

    if (u_mode == 0) {
      float contrast = 1.0 + u_enhancement * 0.65;
      color = clamp((color - 0.5) * contrast + 0.5, 0.0, 1.0);
      gl_FragColor = vec4(color, 1.0);
      return;
    }

    if (u_mode == 1) {
      float low = 0.06 + u_enhancement * 0.08;
      float high = 0.97 - u_enhancement * 0.08;
      gray = smoothstep(low, high, gray);
      gl_FragColor = vec4(vec3(gray), 1.0);
      return;
    }

    vec2 radius = u_texel * (6.0 + u_enhancement * 12.0);
    float localMean = 0.0;
    localMean += luminanceAt(sourceUv + radius * vec2(-1.0, -1.0));
    localMean += luminanceAt(sourceUv + radius * vec2( 0.0, -1.0));
    localMean += luminanceAt(sourceUv + radius * vec2( 1.0, -1.0));
    localMean += luminanceAt(sourceUv + radius * vec2(-1.0,  0.0));
    localMean += gray;
    localMean += luminanceAt(sourceUv + radius * vec2( 1.0,  0.0));
    localMean += luminanceAt(sourceUv + radius * vec2(-1.0,  1.0));
    localMean += luminanceAt(sourceUv + radius * vec2( 0.0,  1.0));
    localMean += luminanceAt(sourceUv + radius * vec2( 1.0,  1.0));
    localMean /= 9.0;
    float bias = 0.035 + u_enhancement * 0.085;
    float monochrome = step(localMean - bias, gray);
    gl_FragColor = vec4(vec3(monochrome), 1.0);
  }
`;
