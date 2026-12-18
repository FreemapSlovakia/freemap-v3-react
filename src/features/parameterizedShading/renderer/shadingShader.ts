// The shading in GLSL ES 3.00; the maths and tables mirror terrain-tiles, so
// keep them in step with it.

export const SHADING_VERTEX_SHADER = `#version 300 es
void main() {
  // One triangle covering the viewport.
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

export const SHADING_FRAGMENT_SHADER = `#version 300 es
precision highp float;
precision highp int;

const float HALF_PI = 1.5707963267948966;
const float PI = 3.141592653589793;
const float TAU = 6.283185307179586;
const float EQUATOR_M = TAU * 6378137.0;

const int NUM_STOPS = 16;
const int NUM_COMPONENTS = 8;

// No-data texels hold this sentinel instead of NaN: drivers may fold NaN tests away.
const float NO_DATA_ABOVE = -1.0e38;

struct ColorStop {
  float value;
  vec4 color;
};

struct ShadingComponent {
  uint method;
  float azimuth;
  float altitude;
  float contrast;
  float brightness;
  float exaggeration;
  uint colorCount;
  // Between contours, metres; for local dominance the observer's height, pixels.
  float interval;
  float lineWidth;
  // In pixels, as resolved for this tile.
  uint radius;
  // Sky view: 0 sky-view factor, 1 positive openness, 2 negative openness.
  // Roughness: 0 terrain ruggedness index, 1 range of heights.
  // Surface curvature: 0 profile, 1 plan, 2 mean.
  uint mode;
  float pad;
  ColorStop colors[NUM_STOPS];
};

layout(std140) uniform Shading {
  uint componentCount;
  uint zoom;
  uint tileY;
  // Texture pixels beyond each tile edge.
  uint border;
  vec4 backgroundColor;
  ShadingComponent components[NUM_COMPONENTS];
} shading;

uniform highp sampler2D elev;

// Output side in pixels; may differ from the tile's 256 texels.
uniform float outSize;

out vec4 fragColor;

ivec2 texSize;

bool valid(float h) {
  return h > NO_DATA_ABOVE;
}

float getElev(ivec2 coord) {
  // Clamped here, as texelFetch ignores the texture's wrapping.
  return texelFetch(elev, clamp(coord, ivec2(0), texSize - 1), 0).r;
}

// Ground size of a pixel shrinks with cos(latitude); the row's latitude comes
// from the tile's Web Mercator y. The texture is the tile plus its border.
float groundPx(int y) {
  float tiles = exp2(float(shading.zoom));

  float rows = float(texSize.y - 2 * int(shading.border));

  float mercY = PI * (1.0 - 2.0 * (float(shading.tileY) + (float(y - int(shading.border)) + 0.5) / rows) / tiles);

  float lat = atan(sinh(mercY));

  return EQUATOR_M * cos(lat) / rows / tiles;
}

// atan(v.y, v.x), which some drivers get wrong where either is 0.
float angleOf(vec2 v) {
  if (v.y == 0.0) {
    return v.x < 0.0 ? PI : 0.0;
  }

  return v.x != 0.0 ? atan(v.y, v.x) : HALF_PI * sign(v.y);
}

// Height change per pixel, by Horn's method; false when a neighbour has no data.
bool getGradient(ivec2 pos, out vec2 gradient) {
  float nn = getElev(pos + ivec2(-1, -1));
  float nz = getElev(pos + ivec2(-1, 0));
  float np = getElev(pos + ivec2(-1, 1));
  float zn = getElev(pos + ivec2(0, -1));
  float zp = getElev(pos + ivec2(0, 1));
  float pn = getElev(pos + ivec2(1, -1));
  float pz = getElev(pos + ivec2(1, 0));
  float pp = getElev(pos + ivec2(1, 1));

  float dzdx = -nn + pn - 2.0 * nz + 2.0 * pz - np + pp;

  float dzdy = -nn - 2.0 * zn - pn + np + 2.0 * zp + pp;

  gradient = vec2(dzdx, dzdy) / 8.0;

  return valid(nn) && valid(nz) && valid(np) && valid(zn) && valid(zp) && valid(pn) && valid(pz) && valid(pp);
}

vec3 getNormal(vec2 gradient, ivec2 pos, float exaggeration) {
  vec2 g = gradient / (groundPx(pos.y) / exaggeration);

  vec3 normal = normalize(vec3(-g.x, -g.y, 1.0));

  return normal.z == 0.0 ? vec3(0.0) : normal;
}

// How far the mean height within radius pixels lies above the centre, per
// pixel of ground: positive in hollows, negative on ridges. Pixels without data
// are left out; false when none is left. Every pixel up to 8 away, sparser beyond.
bool getCurvature(ivec2 pos, float exaggeration, uint radius, out float curvature) {
  int r = int(min(radius, shading.border));

  int stride = max((r + 7) / 8, 1);

  int reach = r / stride;

  float sum = 0.0;

  float n = 0.0;

  for (int i = -reach; i <= reach; i++) {
    for (int j = -reach; j <= reach; j++) {
      float h = getElev(pos + ivec2(j, i) * stride);

      if (valid(h)) {
        sum += h;

        n += 1.0;
      }
    }
  }

  float centre = getElev(pos);

  curvature = ((sum - centre) / (n - 1.0) - centre) / groundPx(pos.y) * exaggeration;

  return n > 1.0;
}

const float S = 0.38268343;
const float C = 0.9238795;
const float H = 0.70710677;

// Unit steps every 22.5° clockwise from north, the literals terrain-tiles uses.
const vec2 SKY_DIRECTIONS[16] = vec2[16](
  vec2(0.0, -1.0), vec2(S, -C), vec2(H, -H), vec2(C, -S),
  vec2(1.0, 0.0), vec2(C, S), vec2(H, H), vec2(S, C),
  vec2(0.0, 1.0), vec2(-S, C), vec2(-H, H), vec2(-C, S),
  vec2(-1.0, 0.0), vec2(-C, -S), vec2(-H, -H), vec2(-S, -C)
);

// Distances walked out along each direction, pixels: denser near.
const int SKY_STEPS[12] = int[12](1, 2, 3, 4, 6, 8, 11, 16, 23, 32, 45, 64);

// The sky view from the horizon within radius: sky-view factor 0–1, or
// openness in degrees. Pixels without data are left out; false when none is left.
bool getSkyView(ivec2 pos, float exaggeration, uint radius, uint mode, out float view) {
  int r = int(min(radius, shading.border));

  float run = groundPx(pos.y) / exaggeration;

  float h0 = getElev(pos);

  float sum = 0.0;

  float n = 0.0;

  for (int k = 0; k < 16; k++) {
    vec2 dir = SKY_DIRECTIONS[k];

    float hi = -1e30;

    float lo = 1e30;

    bool found = false;

    for (int s = 0; s < 13; s++) {
      // The steps below r, then r itself.
      int stepPx = SKY_STEPS[min(s, 11)];

      int d = s < 12 && stepPx < r ? stepPx : r;

      // floor(+0.5), as round() takes halves to even.
      vec2 o = floor(dir * float(d) + 0.5);

      float h = getElev(pos + ivec2(o));

      if (valid(h)) {
        float t = (h - h0) / (length(o) * run);

        hi = max(hi, t);

        lo = min(lo, t);

        found = true;
      }

      if (d == r) {
        break;
      }
    }

    if (found) {
      n += 1.0;

      if (mode == 0u) {
        float t = max(hi, 0.0);

        sum += t / sqrt(1.0 + t * t);
      } else if (mode == 1u) {
        sum += 90.0 - degrees(atan(hi));
      } else {
        sum += 90.0 + degrees(atan(lo));
      }
    }
  }

  view = mode == 0u ? 1.0 - sum / n : sum / n;

  return n > 0.0;
}

// How much the heights of the 8 neighbours differ, per pixel of ground: the
// root of their summed squared differences from the centre (Riley's terrain
// ruggedness index), or the range of all 9. False when one has no data.
bool getRoughness(ivec2 pos, float exaggeration, uint mode, out float roughness) {
  float centre = getElev(pos);

  float sum = 0.0;

  float lo = centre;

  float hi = centre;

  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      float h = getElev(pos + ivec2(x, y));

      if (!valid(h)) {
        return false;
      }

      sum += (h - centre) * (h - centre);

      lo = min(lo, h);

      hi = max(hi, h);
    }
  }

  roughness = (mode == 0u ? sqrt(sum) : hi - lo) / groundPx(pos.y) * exaggeration;

  return true;
}

// Local dominance after Hesse: how steeply an observer standing here looks down
// on the ground between half of radius and radius away, against 1 on flat
// ground. Pixels without data are left out; false when none is left.
bool getLocalDominance(ivec2 pos, float exaggeration, uint radius, float observer, out float dominance) {
  int outer = int(min(radius, shading.border));

  int inner = max(outer / 2, 1);

  int stride = max((outer - inner + 7) / 8, 1);

  float scale = exaggeration / groundPx(pos.y);

  float h0 = getElev(pos);

  float sum = 0.0;

  float flatSum = 0.0;

  for (int k = 0; k < 16; k++) {
    for (int d = inner; d <= outer; d += stride) {
      vec2 o = floor(SKY_DIRECTIONS[k] * float(d) + 0.5);

      float h = getElev(pos + ivec2(o));

      if (valid(h)) {
        float dist = length(o);

        // A ring further out covers more ground.
        float weight = (2.0 * dist + 1.0) / dist;

        sum += max((h0 - h) * scale + observer, 0.0) * weight;

        flatSum += observer * weight;
      }
    }
  }

  dominance = sum / flatSum;

  return flatSum > 0.0;
}

// Curvature of the 3×3 neighbourhood (Zevenbergen & Thorne), per pixel of
// ground and positive on convex ground: the second derivative along the slope
// (profile), across it (plan), or their mean. Flat ground takes the mean.
// False when a pixel has no data.
bool getSurfaceCurvature(ivec2 pos, float exaggeration, uint mode, out float curvature) {
  float nn = getElev(pos + ivec2(-1, -1));
  float nz = getElev(pos + ivec2(-1, 0));
  float np = getElev(pos + ivec2(-1, 1));
  float zn = getElev(pos + ivec2(0, -1));
  float zz = getElev(pos);
  float zp = getElev(pos + ivec2(0, 1));
  float pn = getElev(pos + ivec2(1, -1));
  float pz = getElev(pos + ivec2(1, 0));
  float pp = getElev(pos + ivec2(1, 1));

  if (!(valid(nn) && valid(nz) && valid(np) && valid(zn) && valid(zz) && valid(zp) && valid(pn) && valid(pz) && valid(pp))) {
    return false;
  }

  float p = (pz - nz) * 0.5;
  float q = (zp - zn) * 0.5;
  float r = pz + nz - 2.0 * zz;
  float t = zp + zn - 2.0 * zz;
  float s = (pp - pn - np + nn) * 0.25;

  float g2 = p * p + q * q;

  float k = (r + t) * 0.5;

  if (mode == 0u && g2 > 0.0) {
    k = (p * p * r + 2.0 * p * q * s + q * q * t) / g2;
  } else if (mode == 1u && g2 > 0.0) {
    k = (q * q * r - 2.0 * p * q * s + p * p * t) / g2;
  }

  curvature = -k / groundPx(pos.y) * exaggeration;

  return true;
}

vec4 interpolateColor(int c, float t) {
  int count = int(shading.components[c].colorCount);

  if (count == 0) {
    return vec4(0.0);
  }

  if (count == 1 || t < shading.components[c].colors[0].value) {
    return shading.components[c].colors[0].color;
  }

  for (int i = 0; i < NUM_STOPS - 1; i++) {
    ColorStop s1 = shading.components[c].colors[i + 1];

    if (t < s1.value) {
      ColorStop s0 = shading.components[c].colors[i];

      return mix(s0.color, s1.color, (t - s0.value) / (s1.value - s0.value));
    }

    if (i + 1 == count - 1) {
      return s1.color;
    }
  }

  return shading.components[c].colors[NUM_STOPS - 1].color;
}

void main() {
  texSize = textureSize(elev, 0);

  int border = int(shading.border);

  float texelsPerPixel = float(texSize.y - 2 * border) / outSize;

  // Drawn into a texture, row 0 (gl_FragCoord's bottom) is its first, the
  // north, as elevation rows run. Each pixel takes the texel it falls in.
  ivec2 pos2 = ivec2(floor(gl_FragCoord.xy * texelsPerPixel)) + border;

  float elevation = getElev(pos2);

  vec4 bg = shading.backgroundColor;

  // No source covers it: land nothing describes, as the sea has data.
  if (!valid(elevation)) {
    fragColor = vec4(bg.rgb * bg.a, bg.a);

    return;
  }

  vec3 sumRgb = vec3(0.0);
  float sumAlpha = 0.0;
  float alphaProduct = 1.0;

  // Read once, on the first layer that needs it.
  vec2 gradient = vec2(0.0);

  bool hasGradient = false;

  bool gradientValid = false;

  vec3 normal = vec3(0.0, 0.0, 1.0);

  // Exaggeration the normal was computed with; reused while it stays the same.
  float normalExaggeration = -1.0;

  for (int i = 0; i < NUM_COMPONENTS; i++) {
    if (uint(i) >= shading.componentCount) {
      break;
    }

    uint method = shading.components[i].method;

    float exaggeration = shading.components[i].exaggeration;

    float intensity = 0.0;

    bool needsNormal = method < 4u || method == 5u;

    if ((needsNormal || method == 7u) && !hasGradient) {
      gradientValid = getGradient(pos2, gradient);

      hasGradient = true;
    }

    if (needsNormal && exaggeration != normalExaggeration) {
      normal = gradientValid ? getNormal(gradient, pos2, exaggeration) : vec3(0.0, 0.0, 1.0);

      normalExaggeration = exaggeration;
    }

    vec4 color = vec4(0.0);

    if (method == 0u) {
      // hillshade-igor
      float slopeAngle = acos(clamp(normal.z, -1.0, 1.0)); // radians from vertical

      // atan(0, 0) is undefined in GLSL; a flat pixel's intensity is 0 anyway.
      if (slopeAngle > 0.0) {
        float aspectDiff = abs(mod(angleOf(normal.xy), TAU) - mod(shading.components[i].azimuth - HALF_PI, TAU));

        if (aspectDiff > PI) {
          aspectDiff = TAU - aspectDiff;
        }

        float aspectStrength = 1.0 - aspectDiff / PI;

        intensity = slopeAngle / HALF_PI * 2.0 * aspectStrength;
      }

      color = shading.components[i].colors[0].color;
    } else if (method == 1u) {
      // hillshade-classic
      float azimuth = shading.components[i].azimuth;

      float zenith = HALF_PI - shading.components[i].altitude;

      vec3 light = vec3(sin(azimuth) * sin(zenith), -cos(azimuth) * sin(zenith), cos(zenith));

      intensity = dot(normal, light);

      color = shading.components[i].colors[0].color;
    } else if (method == 2u) {
      // slope-igor
      intensity = acos(clamp(normal.z, -1.0, 1.0)) / HALF_PI;

      color = shading.components[i].colors[0].color;
    } else if (method == 3u) {
      // slope-classic
      float zenith = HALF_PI - shading.components[i].altitude;

      intensity = cos(zenith) * normal.z + sin(zenith) * length(normal.xy);

      color = shading.components[i].colors[0].color;
    } else if (method == 4u) {
      // color-relief
      intensity = 1.0;

      color = interpolateColor(i, elevation);
    } else if (method == 5u) {
      // aspect
      intensity = 1.0;

      if (normal.z <= 0.9999) {
        float angle = angleOf(vec2(-normal.y, normal.x));

        color = interpolateColor(i, angle < 0.0 ? angle + TAU : angle);
      }
    } else if (method == 6u) {
      // curvature
      intensity = 1.0;

      float curvature;

      if (getCurvature(pos2, exaggeration, shading.components[i].radius, curvature)) {
        color = interpolateColor(i, curvature);
      }
    } else if (method == 7u) {
      // contours: pixels to the nearest contour, its height away over the gradient.
      float interval = shading.components[i].interval;

      float off = abs(fract(elevation / interval + 0.5) - 0.5) * interval;

      float g = length(gradient);

      // Antialiased over one pixel; no data, or flat, draws nothing.
      intensity = gradientValid && g > 0.0 ? clamp(shading.components[i].lineWidth * 0.5 + 0.5 - off / g, 0.0, 1.0) : 0.0;

      color = shading.components[i].colors[0].color;
    } else if (method == 8u) {
      // sky view
      intensity = 1.0;

      float v;

      if (getSkyView(pos2, exaggeration, shading.components[i].radius, shading.components[i].mode, v)) {
        color = interpolateColor(i, v);
      }
    } else if (method == 9u) {
      // roughness
      intensity = 1.0;

      float roughness;

      if (getRoughness(pos2, exaggeration, shading.components[i].mode, roughness)) {
        color = interpolateColor(i, roughness);
      }
    } else if (method == 10u) {
      // local dominance
      intensity = 1.0;

      float dominance;

      if (getLocalDominance(pos2, exaggeration, shading.components[i].radius, shading.components[i].interval, dominance)) {
        color = interpolateColor(i, dominance);
      }
    } else if (method == 11u) {
      // surface curvature
      intensity = 1.0;

      float curvature;

      if (getSurfaceCurvature(pos2, exaggeration, shading.components[i].mode, curvature)) {
        color = interpolateColor(i, curvature);
      }
    }

    // Hillshade and slope with a gradient look their number up on the stops,
    // slope-igor's in degrees, and take the colour as colour relief does.
    if (method < 4u && shading.components[i].colorCount > 1u) {
      color = interpolateColor(i, method == 2u ? intensity * 90.0 : intensity);

      intensity = 1.0;
    }

    float contrast = shading.components[i].contrast;

    float brightness = shading.components[i].brightness;

    // Contours take contrast and brightness on the line only, faded by its
    // antialiasing; off it they must stay clear, not tint or erase the tile.
    float modulated = method == 7u
      ? intensity * max(contrast * 0.5 + 0.5 + brightness, 0.0)
      : contrast * (intensity - 0.5) + 0.5 + brightness;

    float alpha = color.a * modulated;

    sumRgb += alpha * color.rgb;

    sumAlpha += alpha;

    alphaProduct *= 1.0 - alpha;
  }

  vec3 fgRgb = vec3(0.0);

  if (sumAlpha != 0.0) {
    fgRgb = clamp(sumRgb / sumAlpha, vec3(0.0), vec3(1.0));
  }

  float fgA = 1.0 - clamp(alphaProduct, 0.0, 1.0);

  // Premultiplied, as the context's drawing buffer is.
  fragColor = vec4(fgRgb * fgA + bg.rgb * bg.a * (1.0 - fgA), fgA + bg.a * (1.0 - fgA));
}
`;
