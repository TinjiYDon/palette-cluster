/**
 * 自研 K-means（含 K-means++ 初始化）
 */
(function (global) {
  'use strict';

  function copyPoint(p) {
    return p.slice();
  }

  function meanOf(points, dim) {
    var m = new Array(dim);
    for (var d = 0; d < dim; d++) m[d] = 0;
    if (!points.length) return m;
    for (var i = 0; i < points.length; i++) {
      for (var j = 0; j < dim; j++) m[j] += points[i][j];
    }
    for (var k = 0; k < dim; k++) m[k] /= points.length;
    return m;
  }

  /** K-means++ 选初始中心 */
  function initCentroidsPlusPlus(points, k, dist2) {
    var centroids = [];
    var n = points.length;
    centroids.push(copyPoint(points[Math.floor(Math.random() * n)]));

    while (centroids.length < k) {
      var weights = new Array(n);
      var sum = 0;
      for (var i = 0; i < n; i++) {
        var minD = Infinity;
        for (var c = 0; c < centroids.length; c++) {
          var d = dist2(points[i], centroids[c]);
          if (d < minD) minD = d;
        }
        weights[i] = minD;
        sum += minD;
      }
      if (sum === 0) {
        centroids.push(copyPoint(points[Math.floor(Math.random() * n)]));
        continue;
      }
      var r = Math.random() * sum;
      var acc = 0;
      var chosen = n - 1;
      for (var j = 0; j < n; j++) {
        acc += weights[j];
        if (acc >= r) {
          chosen = j;
          break;
        }
      }
      centroids.push(copyPoint(points[chosen]));
    }
    return centroids;
  }

  /**
   * @param {number[][]} points
   * @param {number} k
   * @param {{maxIter?:number, dist2?:Function, seedCentroids?:number[][]}} options
   */
  function kmeans(points, k, options) {
    options = options || {};
    var maxIter = options.maxIter || 30;
    var dist2 = options.dist2 || function (a, b) {
      var s = 0;
      for (var i = 0; i < a.length; i++) {
        var d = a[i] - b[i];
        s += d * d;
      }
      return s;
    };

    if (!points.length) {
      return { centroids: [], labels: [], sizes: [], iterations: 0 };
    }

    k = Math.max(1, Math.min(k, points.length));
    var dim = points[0].length;
    var centroids = options.seedCentroids
      ? options.seedCentroids.map(copyPoint)
      : initCentroidsPlusPlus(points, k, dist2);

    var labels = new Array(points.length);
    var iterations = 0;
    var changed = true;

    while (changed && iterations < maxIter) {
      changed = false;
      iterations++;

      for (var i = 0; i < points.length; i++) {
        var best = 0;
        var bestD = Infinity;
        for (var c = 0; c < k; c++) {
          var d = dist2(points[i], centroids[c]);
          if (d < bestD) {
            bestD = d;
            best = c;
          }
        }
        if (labels[i] !== best) {
          labels[i] = best;
          changed = true;
        }
      }

      var buckets = new Array(k);
      for (var b = 0; b < k; b++) buckets[b] = [];
      for (var p = 0; p < points.length; p++) {
        buckets[labels[p]].push(points[p]);
      }

      for (var ci = 0; ci < k; ci++) {
        if (buckets[ci].length === 0) {
          centroids[ci] = copyPoint(points[Math.floor(Math.random() * points.length)]);
        } else {
          centroids[ci] = meanOf(buckets[ci], dim);
        }
      }
    }

    var sizes = new Array(k);
    for (var s = 0; s < k; s++) sizes[s] = 0;
    for (var li = 0; li < labels.length; li++) sizes[labels[li]]++;

    return {
      centroids: centroids,
      labels: labels,
      sizes: sizes,
      iterations: iterations
    };
  }

  global.KMeans = { cluster: kmeans };
})(window);
