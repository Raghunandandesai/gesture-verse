export const PARTICLE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uEnvMode;
  uniform float uPixelRatio;
  uniform float uPointSize;
  uniform float uColorIntensity;
  uniform float uExpansion;
  uniform float uCompression;
  uniform float uPinch;
  uniform float uPeace;
  uniform float uPointing;
  uniform vec3 uHandOffset;
  uniform float uAudioAmp;
  uniform float uAudioBass;
  uniform float uAudioTreble;
  uniform float uAudioPulse;
  uniform float uMotionImpulse;

  attribute vec3 aColor;
  attribute float aSize;
  attribute vec3 aRandom;
  attribute vec3 aTargetPos;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vGlow;

  mat2 rot2(float a) {
    float c = cos(a);
    float s = sin(a);
    return mat2(c, -s, s, c);
  }

  void main() {
    vec3 pos = position;
    float phase = aRandom.x * 6.2831853;
    float speed = 0.55 + aRandom.y * 0.9;
    float radialSeed = aRandom.z;

    // 1. Environment-specific continuous motion
    if (uEnvMode < 0.5) {
      // GALAXY MODE: differential Keplerian spin + subtle breathing wave
      float r = length(pos.xz) + 0.35;
      float spin = uTime * (0.28 + uAudioBass * 0.15) / pow(r * 0.25 + 0.65, 0.72);
      pos.xz = rot2(spin) * pos.xz;
      pos.y += sin(uTime * 0.8 + phase + r * 0.45) * (0.12 + uAudioAmp * 0.35);
    } else if (uEnvMode < 1.5) {
      // BLACK HOLE MODE: high-speed accretion disk spiral + polar jet lift
      float isJet = step(0.86, radialSeed);
      if (isJet > 0.5) {
        float jetFlow = fract(radialSeed * 5.0 + uTime * (0.45 + uAudioAmp * 0.6));
        float dir = sign(pos.y + 0.0001);
        pos.y = dir * (1.2 + jetFlow * 10.5);
        pos.xz *= (0.45 + jetFlow * 1.4);
        pos.xz = rot2(uTime * 1.6 + jetFlow * 4.0) * pos.xz;
      } else {
        float r = length(pos.xz) + 0.25;
        float orbitSpeed = uTime * (1.6 / (r * 0.32 + 0.45));
        pos.xz = rot2(orbitSpeed) * pos.xz;
        pos.y += sin(orbitSpeed * 2.0 + phase) * (0.08 + uAudioBass * 0.3);
      }
    } else if (uEnvMode < 2.5) {
      // PARTICLE EXPLOSION MODE: breathing volumetric nebula + harmonic shell drift
      float burst = 1.0 + sin(uTime * 1.2 + phase) * (0.08 + uAudioAmp * 0.45);
      pos *= burst;
      pos.xy = rot2(uTime * 0.14 * speed) * pos.xy;
      pos.yz = rot2(uTime * 0.11) * pos.yz;
    } else if (uEnvMode < 3.5) {
      // COSMIC TUNNEL MODE: continuous hyperspace stream toward camera (+Z)
      float tunnelDepth = 36.0;
      float flowSpeed = 5.2 + uAudioAmp * 6.5 + uExpansion * 4.0;
      float zShifted = mod(pos.z + uTime * flowSpeed + 18.0, tunnelDepth) - 18.0;
      pos.z = zShifted;
      float twist = zShifted * 0.09 + uTime * 0.35;
      pos.xy = rot2(twist) * pos.xy;
      pos.xy *= (1.0 + uAudioBass * 0.28);
    } else if (uEnvMode < 4.5) {
      // NEON WAVE MODE: harmonic 3D acoustic ocean
      float dist = length(pos.xz);
      float bassWave = sin(pos.x * 0.55 + uTime * (1.4 + uAudioBass * 1.8)) *
                       cos(pos.z * 0.55 - uTime * 1.1);
      float ripple = sin(dist * 0.9 - uTime * (2.6 + uAudioAmp * 2.4));
      float heightScale = 0.85 + uAudioBass * 2.4 + uAudioAmp * 1.8 + uAudioTreble * 0.9;
      pos.y += (bassWave * 0.85 + ripple * 0.45) * heightScale;
    } else if (uEnvMode < 5.5) {
      // RPS ROCK SPHERE MODE: rotating 3D spherical light orb
      pos.xz = rot2(uTime * 0.55 * speed) * pos.xz;
      pos.xy = rot2(uTime * 0.22) * pos.xy;
      pos *= (1.0 + sin(uTime * 2.0 + phase) * 0.035);
    } else if (uEnvMode < 6.5) {
      // RPS PAPER MODE: Flat lights with ZERO movement
      vec4 staticMv = modelViewMatrix * vec4(pos, 1.0);
      gl_Position = projectionMatrix * staticMv;
      gl_PointSize = clamp(aSize * uPointSize * uPixelRatio * (22.0 / max(1.0, -staticMv.z)), 2.0, 28.0);
      vColor = aColor * uColorIntensity;
      vGlow = 0.85;
      vAlpha = 0.94;
      return;
    } else {
      // RPS SCISSORS MODE: Crossed luminous blades with subtle shimmer
      pos.z += sin(uTime * 2.4 + phase) * 0.06;
      pos.xz = rot2(sin(uTime * 0.7) * 0.14) * pos.xz;
    }

    // 2. Gesture Transformations (smoothly damped in JS)
    // Open Palm / Loud voice -> outward expansion
    vec3 radialDir = normalize(pos + vec3(0.0001, 0.0002, 0.0001));
    pos += radialDir * (uExpansion * 3.8 + uAudioAmp * 1.45 + uMotionImpulse * 1.1);

    // Closed Fist -> compress toward dense glowing energy sphere
    vec3 sphereTarget = normalize(aTargetPos + vec3(0.0001)) * (1.9 + sin(uTime * 4.0 + phase) * 0.16);
    pos = mix(pos, sphereTarget, clamp(uCompression, 0.0, 1.0));

    // Pinch -> gravitational attraction singularity toward hand focus
    vec3 focusPoint = uHandOffset * vec3(5.5, 4.0, 2.5);
    vec3 toFocus = focusPoint - pos;
    float focusDist = length(toFocus) + 0.35;
    float pull = uPinch * (3.6 / (focusDist * 0.35 + 1.0));
    pos += normalize(toFocus + vec3(0.0001)) * pull;
    pos.xz = rot2(uPinch * (1.6 / (focusDist * 0.4 + 0.5))) * pos.xz;

    // Peace Sign -> dual-helix ribbon swirl animation
    if (uPeace > 0.01) {
      float helixAngle = phase + uTime * 2.6 + pos.y * 0.45;
      vec3 helixPos = vec3(
        cos(helixAngle) * (2.8 + radialSeed * 1.8),
        sin(phase * 2.0 + uTime * 1.5) * 4.2,
        sin(helixAngle) * (2.8 + radialSeed * 1.8)
      );
      pos = mix(pos, helixPos, clamp(uPeace * 0.85, 0.0, 0.9));
    }

    // Pointing -> directional particle stream toward hand vector
    if (uPointing > 0.01) {
      float streamT = fract(radialSeed + uTime * 0.75);
      vec3 streamOrigin = -focusPoint * 0.65;
      vec3 streamEnd = focusPoint * 1.35 + vec3(sin(phase) * 0.6, cos(phase) * 0.6, sin(phase * 1.7) * 0.6);
      vec3 streamPos = mix(streamOrigin, streamEnd, streamT);
      pos = mix(pos, streamPos, clamp(uPointing * 0.82, 0.0, 0.88));
    }

    // Continuous sound pulse & hand translation offset
    pos *= (1.0 + sin(uTime * 6.0) * uAudioPulse * 0.14);
    pos += uHandOffset * vec3(4.2, 3.0, 1.2) * (1.0 - uCompression * 0.4);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float trebleSparkle = 1.0 + uAudioTreble * (0.45 + 0.55 * sin(uTime * 9.0 + phase));
    float energyBoost = 1.0 + uExpansion * 0.35 + uCompression * 0.3 + uAudioAmp * 0.45;
    float basePt = aSize * uPointSize * uPixelRatio * energyBoost * trebleSparkle;
    gl_PointSize = clamp(basePt * (24.0 / max(1.0, -mvPosition.z)), 1.5, 42.0);

    // Brightness boost from treble, open palm, and fist core
    vec3 boostTint = mix(aColor, vec3(0.92, 0.98, 1.0), clamp(uAudioTreble * 0.45 + uCompression * 0.3, 0.0, 0.65));
    vColor = boostTint * uColorIntensity * (1.0 + uExpansion * 0.25 + uAudioAmp * 0.3);
    vGlow = clamp(0.65 + uAudioTreble * 0.5 + uCompression * 0.35, 0.5, 1.6);

    float depthFade = smoothstep(55.0, 8.0, -mvPosition.z);
    vAlpha = clamp(0.75 + uAudioAmp * 0.25, 0.4, 1.0) * depthFade;
  }
`;

export const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vGlow;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Crisp luminous star core + soft neon falloff
    float core = smoothstep(0.5, 0.02, d);
    float hotspot = pow(smoothstep(0.32, 0.0, d), 2.2) * vGlow;
    vec3 finalColor = vColor * core + vec3(1.0) * hotspot * 0.55;
    float alpha = core * vAlpha;

    gl_FragColor = vec4(finalColor, alpha);
  }
`;
