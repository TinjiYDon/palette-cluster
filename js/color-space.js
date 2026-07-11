/**
 * RGB ↔ LAB 颜色空间转换与距离计算
 * LAB 使用 D65 白点、sRGB 假设
 */
(function (global) {
  'use strict';

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function srgbToLinear(c) {
    var v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }

  function linearToSrgb(c) {
    var v = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    return clamp(Math.round(v * 255), 0, 255);
  }

  function rgbToXyz(r, g, b) {
    var R = srgbToLinear(r);
    var G = srgbToLinear(g);
    var B = srgbToLinear(b);
    return {
      x: R * 0.4124564 + G * 0.3575761 + B * 0.1804375,
      y: R * 0.2126729 + G * 0.7151522 + B * 0.072175,
      z: R * 0.0193339 + G * 0.119192 + B * 0.9503041
    };
  }

  function xyzToRgb(x, y, z) {
    var R = x * 3.2404542 + y * -1.5371385 + z * -0.4985314;
    var G = x * -0.969266 + y * 1.8760108 + z * 0.041556;
    var B = x * 0.0556434 + y * -0.2040259 + z * 1.0572252;
    return {
      r: linearToSrgb(R),
      g: linearToSrgb(G),
      b: linearToSrgb(B)
    };
  }

  function pivotLab(t) {
    var delta = 6 / 29;
    return t > Math.pow(delta, 3) ? Math.cbrt(t) : t / (3 * delta * delta) + 4 / 29;
  }

  function unpivotLab(t) {
    var delta = 6 / 29;
    return t > delta ? t * t * t : 3 * delta * delta * (t - 4 / 29);
  }

  /** @returns {[L,a,b]} L∈[0,100] */
  function rgbToLab(r, g, b) {
    var xyz = rgbToXyz(r, g, b);
    // D65
    var xn = 0.95047;
    var yn = 1.0;
    var zn = 1.08883;
    var fx = pivotLab(xyz.x / xn);
    var fy = pivotLab(xyz.y / yn);
    var fz = pivotLab(xyz.z / zn);
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  }

  function labToRgb(L, a, b) {
    var fy = (L + 16) / 116;
    var fx = fy + a / 500;
    var fz = fy - b / 200;
    var xn = 0.95047;
    var yn = 1.0;
    var zn = 1.08883;
    return xyzToRgb(unpivotLab(fx) * xn, unpivotLab(fy) * yn, unpivotLab(fz) * zn);
  }

  function rgbToHex(r, g, b) {
    function h(n) {
      var s = clamp(Math.round(n), 0, 255).toString(16);
      return s.length === 1 ? '0' + s : s;
    }
    return '#' + h(r) + h(g) + h(b);
  }

  function rgbToHsv(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;
    var max = Math.max(r, g, b);
    var min = Math.min(r, g, b);
    var d = max - min;
    var h = 0;
    var s = max === 0 ? 0 : d / max;
    var v = max;
    if (d !== 0) {
      switch (max) {
        case r:
          h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
          break;
        case g:
          h = ((b - r) / d + 2) / 6;
          break;
        default:
          h = ((r - g) / d + 4) / 6;
          break;
      }
    }
    return { h: h * 360, s: s, v: v };
  }

  function pointFromRgb(r, g, b, space) {
    if (space === 'lab') {
      return rgbToLab(r, g, b);
    }
    return [r, g, b];
  }

  function rgbFromPoint(point, space) {
    if (space === 'lab') {
      return labToRgb(point[0], point[1], point[2]);
    }
    return {
      r: clamp(Math.round(point[0]), 0, 255),
      g: clamp(Math.round(point[1]), 0, 255),
      b: clamp(Math.round(point[2]), 0, 255)
    };
  }

  function dist2(a, b) {
    var s = 0;
    for (var i = 0; i < a.length; i++) {
      var d = a[i] - b[i];
      s += d * d;
    }
    return s;
  }

  global.ColorSpace = {
    rgbToLab: rgbToLab,
    labToRgb: labToRgb,
    rgbToHex: rgbToHex,
    rgbToHsv: rgbToHsv,
    pointFromRgb: pointFromRgb,
    rgbFromPoint: rgbFromPoint,
    dist2: dist2,
    clamp: clamp
  };
})(window);
