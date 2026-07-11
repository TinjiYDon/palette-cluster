const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const sandbox = { console, Math, Array, Object, Number, String, JSON, Error, Promise };
sandbox.window = sandbox;
sandbox.global = sandbox;
vm.createContext(sandbox);

for (const f of ['color-space.js', 'kmeans.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, 'js', f), 'utf8'), sandbox);
}

const pts = [];
for (let i = 0; i < 40; i++) pts.push([10, 10, 10]);
for (let i = 0; i < 40; i++) pts.push([200, 30, 30]);
for (let i = 0; i < 40; i++) pts.push([30, 30, 200]);

const r = sandbox.KMeans.cluster(pts, 3, {
  maxIter: 20,
  dist2: sandbox.ColorSpace.dist2
});
console.log('sizes', r.sizes.join(','), 'iters', r.iterations);

const lab = sandbox.ColorSpace.rgbToLab(255, 0, 0);
const back = sandbox.ColorSpace.labToRgb(lab[0], lab[1], lab[2]);
console.log('lab roundtrip', back);
console.log('hex', sandbox.ColorSpace.rgbToHex(12, 34, 56));

const local = (() => {
  vm.runInContext(fs.readFileSync(path.join(root, 'js', 'ai-harmony.js'), 'utf8'), sandbox);
  return sandbox.AiHarmony.analyzeLocal([
    { label: 'C1', r: 220, g: 40, b: 40, count: 100 },
    { label: 'C2', r: 40, g: 40, b: 220, count: 80 },
    { label: 'C3', r: 240, g: 200, b: 40, count: 60 }
  ]);
})();
console.log('harmony', local.harmonious, local.score);
