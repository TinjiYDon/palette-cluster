/**
 * 主应用：交互绑定与状态
 */
(function () {
  'use strict';

  var PRESET_IMAGES = [
    { id: '01', src: 'images/01.jpg', name: '样图 01' },
    { id: '02', src: 'images/02.jpg', name: '样图 02' },
    { id: '03', src: 'images/03.jpg', name: '样图 03' },
    { id: '04', src: 'images/04.jpg', name: '样图 04' },
    { id: '05', src: 'images/05.jpg', name: '样图 05' },
    { id: '06', src: 'images/06.jpg', name: '样图 06' },
    { id: '07', src: 'images/07.jpg', name: '样图 07' }
  ];

  var state = {
    imageSrc: PRESET_IMAGES[0].src,
    imageName: PRESET_IMAGES[0].name,
    k: 5,
    colorSpace: 'rgb',
    chartType: 'pie',
    clusters: [],
    meta: null,
    busy: false
  };

  var els = {};

  function $(id) {
    return document.getElementById(id);
  }

  function setBusy(busy) {
    state.busy = busy;
    els.runBtn.disabled = busy;
    els.harmonyBtn.disabled = busy || !state.clusters.length;
    els.status.textContent = busy ? '正在聚类…' : els.status.textContent;
  }

  function renderSwatches() {
    els.swatches.innerHTML = '';
    state.clusters.forEach(function (c) {
      var item = document.createElement('div');
      item.className = 'swatch';
      item.innerHTML =
        '<span class="swatch-color" style="background:' +
        c.hex +
        '"></span>' +
        '<span class="swatch-meta">' +
        '<strong>' +
        c.label +
        '</strong> ' +
        c.hex +
        '<br/>像素 ' +
        c.count +
        '</span>';
      els.swatches.appendChild(item);
    });
  }

  function renderMeta() {
    if (!state.meta) {
      els.meta.textContent = '尚未分析';
      return;
    }
    els.meta.textContent =
      '采样 ' +
      state.meta.sampleCount +
      ' 点 · 迭代 ' +
      state.meta.iterations +
      ' 次 · 处理尺寸 ' +
      state.meta.width +
      '×' +
      state.meta.height +
      ' · 空间 ' +
      String(state.colorSpace).toUpperCase() +
      ' · K=' +
      state.k;
  }

  function renderChart() {
    ClusterCharts.render(els.chart, state.clusters, state.chartType);
  }

  async function runCluster() {
    if (state.busy) return;
    setBusy(true);
    els.status.textContent = '读取像素并运行 K-means…';
    try {
      var result = await ImagePipeline.analyzeImage(state.imageSrc, els.workCanvas, {
        k: state.k,
        colorSpace: state.colorSpace
      });
      state.clusters = result.clusters;
      state.meta = result;
      renderSwatches();
      renderMeta();
      renderChart();
      els.harmonyOut.className = 'harmony-out';
      els.harmonyOut.textContent = '聚类完成。可点击「判断配色和谐度」。';
      els.status.textContent = '完成 · ' + state.imageName;
      els.harmonyBtn.disabled = !state.clusters.length;
    } catch (err) {
      console.error(err);
      els.status.textContent = '失败：' + (err.message || err);
    } finally {
      setBusy(false);
    }
  }

  function syncAiFormFromConfig() {
    var cfg = AiHarmony.loadConfig();
    els.aiProvider.value = cfg.provider || 'local';
    var preset = AiHarmony.PROVIDERS[els.aiProvider.value] || AiHarmony.PROVIDERS.local;
    els.aiBase.value = cfg.baseUrl || preset.baseUrl || '';
    els.aiModel.value = cfg.model || preset.model || '';
    els.aiKey.value = cfg.apiKey || '';
    toggleAiFields();
  }

  function toggleAiFields() {
    var isLocal = els.aiProvider.value === 'local';
    els.aiFields.style.opacity = isLocal ? '0.45' : '1';
    els.aiBase.disabled = isLocal;
    els.aiModel.disabled = isLocal;
    els.aiKey.disabled = isLocal;
  }

  function collectAiConfig() {
    var provider = els.aiProvider.value;
    var preset = AiHarmony.PROVIDERS[provider] || AiHarmony.PROVIDERS.custom;
    return {
      provider: provider,
      baseUrl: els.aiBase.value.trim() || preset.baseUrl,
      model: els.aiModel.value.trim() || preset.model,
      apiKey: els.aiKey.value.trim()
    };
  }

  async function runHarmony() {
    if (!state.clusters.length) return;
    els.harmonyOut.textContent = '分析中…';
    var cfg = collectAiConfig();
    AiHarmony.saveConfig(cfg);
    var result = await AiHarmony.judge(state.clusters, cfg);
    var badge = result.harmonious ? '较和谐' : '需注意';
    els.harmonyOut.className = 'harmony-out ' + (result.harmonious ? 'ok' : 'warn');
    var scoreLine =
      result.score != null ? '得分 ' + result.score + ' · ' : '';
    var note = result.fallbackNote ? '\n\n⚠️ ' + result.fallbackNote : '';
    els.harmonyOut.textContent =
      '[' +
      (result.source === 'llm' ? 'LLM' : '本地') +
      '] ' +
      badge +
      ' · ' +
      scoreLine +
      result.summary +
      '\n\n' +
      result.details +
      note;
  }

  function fillPresetSelect() {
    PRESET_IMAGES.forEach(function (img, idx) {
      var opt = document.createElement('option');
      opt.value = img.src;
      opt.textContent = img.name;
      if (idx === 0) opt.selected = true;
      els.preset.appendChild(opt);
    });
  }

  function fillProviderSelect() {
    Object.keys(AiHarmony.PROVIDERS).forEach(function (key) {
      var opt = document.createElement('option');
      opt.value = key;
      opt.textContent = AiHarmony.PROVIDERS[key].name;
      els.aiProvider.appendChild(opt);
    });
  }

  function bind() {
    els.kRange.addEventListener('input', function () {
      state.k = Number(els.kRange.value);
      els.kValue.textContent = String(state.k);
    });

    els.colorSpace.addEventListener('change', function () {
      state.colorSpace = els.colorSpace.value;
    });

    els.chartType.addEventListener('change', function () {
      state.chartType = els.chartType.value;
      renderChart();
    });

    els.preset.addEventListener('change', function () {
      state.imageSrc = els.preset.value;
      var found = PRESET_IMAGES.find(function (p) {
        return p.src === state.imageSrc;
      });
      state.imageName = found ? found.name : '预设图';
      els.preview.src = state.imageSrc;
      els.upload.value = '';
    });

    els.upload.addEventListener('change', function () {
      var file = els.upload.files && els.upload.files[0];
      if (!file) return;
      var url = URL.createObjectURL(file);
      state.imageSrc = url;
      state.imageName = file.name;
      els.preview.src = url;
    });

    els.runBtn.addEventListener('click', runCluster);

    els.aiProvider.addEventListener('change', function () {
      var preset = AiHarmony.PROVIDERS[els.aiProvider.value];
      if (preset) {
        if (preset.baseUrl) els.aiBase.value = preset.baseUrl;
        if (preset.model) els.aiModel.value = preset.model;
      }
      toggleAiFields();
    });

    els.aiSave.addEventListener('click', function () {
      AiHarmony.saveConfig(collectAiConfig());
      els.status.textContent = 'AI 配置已保存到本机';
    });

    els.harmonyBtn.addEventListener('click', runHarmony);
  }

  function init() {
    els = {
      preset: $('presetImage'),
      upload: $('uploadImage'),
      preview: $('preview'),
      workCanvas: $('workCanvas'),
      kRange: $('kRange'),
      kValue: $('kValue'),
      colorSpace: $('colorSpace'),
      chartType: $('chartType'),
      runBtn: $('runBtn'),
      chart: $('chart'),
      swatches: $('swatches'),
      meta: $('meta'),
      status: $('status'),
      aiProvider: $('aiProvider'),
      aiBase: $('aiBase'),
      aiModel: $('aiModel'),
      aiKey: $('aiKey'),
      aiFields: $('aiFields'),
      aiSave: $('aiSave'),
      harmonyBtn: $('harmonyBtn'),
      harmonyOut: $('harmonyOut')
    };

    fillPresetSelect();
    fillProviderSelect();
    syncAiFormFromConfig();
    bind();

    state.k = Number(els.kRange.value);
    els.kValue.textContent = String(state.k);
    els.preview.src = state.imageSrc;
    els.harmonyBtn.disabled = true;
    renderChart();
    runCluster();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
