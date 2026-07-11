/**
 * 图片读取 → 像素采样 → 聚类 → 结果整理
 */
(function (global) {
  'use strict';

  var MAX_SIDE = 180;
  var SAMPLE_STRIDE = 2;

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function () {
        reject(new Error('图片加载失败：' + src));
      };
      img.src = src;
    });
  }

  function drawScaled(img, canvas) {
    var w = img.naturalWidth || img.width;
    var h = img.naturalHeight || img.height;
    var scale = Math.min(1, MAX_SIDE / Math.max(w, h));
    var tw = Math.max(1, Math.round(w * scale));
    var th = Math.max(1, Math.round(h * scale));
    canvas.width = tw;
    canvas.height = th;
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, tw, th);
    ctx.drawImage(img, 0, 0, tw, th);
    return ctx.getImageData(0, 0, tw, th);
  }

  function samplePoints(imageData, colorSpace) {
    var data = imageData.data;
    var w = imageData.width;
    var h = imageData.height;
    var points = [];
    var rgbSamples = [];

    for (var y = 0; y < h; y += SAMPLE_STRIDE) {
      for (var x = 0; x < w; x += SAMPLE_STRIDE) {
        var i = (y * w + x) * 4;
        var a = data[i + 3];
        if (a < 16) continue;
        var r = data[i];
        var g = data[i + 1];
        var b = data[i + 2];
        points.push(ColorSpace.pointFromRgb(r, g, b, colorSpace));
        rgbSamples.push([r, g, b]);
      }
    }
    return { points: points, rgbSamples: rgbSamples, width: w, height: h };
  }

  /**
   * 用簇内原始 RGB 均值作为展示色（更直观）
   */
  function buildClusters(result, rgbSamples, colorSpace) {
    var k = result.centroids.length;
    var buckets = new Array(k);
    for (var i = 0; i < k; i++) buckets[i] = [];

    for (var p = 0; p < result.labels.length; p++) {
      buckets[result.labels[p]].push(rgbSamples[p]);
    }

    var clusters = [];
    for (var c = 0; c < k; c++) {
      var list = buckets[c];
      var count = list.length;
      var r = 0;
      var g = 0;
      var b = 0;
      if (count > 0) {
        for (var j = 0; j < count; j++) {
          r += list[j][0];
          g += list[j][1];
          b += list[j][2];
        }
        r = Math.round(r / count);
        g = Math.round(g / count);
        b = Math.round(b / count);
      } else {
        var fallback = ColorSpace.rgbFromPoint(result.centroids[c], colorSpace);
        r = fallback.r;
        g = fallback.g;
        b = fallback.b;
      }
      clusters.push({
        id: c + 1,
        r: r,
        g: g,
        b: b,
        hex: ColorSpace.rgbToHex(r, g, b),
        count: count,
        centroid: result.centroids[c]
      });
    }

    clusters.sort(function (a, b) {
      return b.count - a.count;
    });
    clusters.forEach(function (cl, idx) {
      cl.id = idx + 1;
      cl.label = 'C' + cl.id;
    });
    return clusters;
  }

  /**
   * @param {string|HTMLImageElement} source
   * @param {HTMLCanvasElement} canvas
   * @param {{k:number, colorSpace:'rgb'|'lab'}} options
   */
  async function analyzeImage(source, canvas, options) {
    var img = typeof source === 'string' ? await loadImage(source) : source;
    var imageData = drawScaled(img, canvas);
    var sampled = samplePoints(imageData, options.colorSpace);
    if (!sampled.points.length) {
      return {
        clusters: [],
        iterations: 0,
        sampleCount: 0,
        width: sampled.width,
        height: sampled.height
      };
    }

    var result = KMeans.cluster(sampled.points, options.k, {
      maxIter: 40,
      dist2: ColorSpace.dist2
    });

    return {
      clusters: buildClusters(result, sampled.rgbSamples, options.colorSpace),
      iterations: result.iterations,
      sampleCount: sampled.points.length,
      width: sampled.width,
      height: sampled.height,
      colorSpace: options.colorSpace,
      k: options.k
    };
  }

  global.ImagePipeline = {
    loadImage: loadImage,
    analyzeImage: analyzeImage,
    MAX_SIDE: MAX_SIDE
  };
})(window);
