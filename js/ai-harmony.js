/**
 * 配色和谐度：本地启发式（免 Key）+ OpenAI 兼容 LLM（可选）
 *
 * 免费额度推荐（需自行注册 Key，勿写入仓库）：
 * - Groq: https://console.groq.com/ （OpenAI 兼容）
 * - 硅基流动: https://cloud.siliconflow.cn/
 * - Google AI Studio / OpenRouter 免费模型
 * 说明：浏览器直连部分厂商可能遇 CORS，失败时自动回退本地分析。
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'color-viz-ai-config';

  var PROVIDERS = {
    local: {
      name: '本地启发式（免 Key）',
      baseUrl: '',
      model: ''
    },
    groq: {
      name: 'Groq（免费额度）',
      baseUrl: 'https://api.groq.com/openai/v1',
      model: 'llama-3.3-70b-versatile'
    },
    siliconflow: {
      name: '硅基流动（免费额度）',
      baseUrl: 'https://api.siliconflow.cn/v1',
      model: 'Qwen/Qwen2.5-7B-Instruct'
    },
    closeaiasia: {
      name: 'CloseAIAsia',
      baseUrl: 'https://api.closeaiasia.com/v1',
      model: 'gpt-4o-mini'
    },
    custom: {
      name: '自定义 OpenAI 兼容',
      baseUrl: '',
      model: ''
    }
  };

  function loadConfig() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      /* ignore */
    }
    return {
      provider: 'local',
      baseUrl: '',
      apiKey: '',
      model: ''
    };
  }

  function saveConfig(cfg) {
    var toStore = {
      provider: cfg.provider,
      baseUrl: cfg.baseUrl || '',
      apiKey: cfg.apiKey || '',
      model: cfg.model || ''
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
  }

  function hueDistance(a, b) {
    var d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
  }

  /**
   * 基于色相关系的本地和谐度启发式（非 LLM，作业演示可用）
   */
  function analyzeLocal(clusters) {
    if (!clusters || clusters.length < 2) {
      return {
        source: 'local',
        harmonious: true,
        score: 0.7,
        summary: '颜色数量过少，暂以中性评价。',
        details: '建议 K≥2 再评估搭配关系。'
      };
    }

    var hsvs = clusters.map(function (c) {
      return ColorSpace.rgbToHsv(c.r, c.g, c.b);
    });

    var pairs = [];
    var complementary = 0;
    var analogous = 0;
    var triadic = 0;
    var clash = 0;

    for (var i = 0; i < hsvs.length; i++) {
      for (var j = i + 1; j < hsvs.length; j++) {
        var d = hueDistance(hsvs[i].h, hsvs[j].h);
        var satAvg = (hsvs[i].s + hsvs[j].s) / 2;
        var relation = '中性';
        if (d >= 150 && d <= 210 && satAvg > 0.25) {
          complementary++;
          relation = '互补/近互补';
        } else if (d <= 40) {
          analogous++;
          relation = '类似色';
        } else if (d >= 110 && d <= 140) {
          triadic++;
          relation = '近三分色';
        } else if (d >= 50 && d <= 90 && satAvg > 0.55) {
          clash++;
          relation = '易冲突区间';
        }
        pairs.push({
          a: clusters[i].label,
          b: clusters[j].label,
          hueDelta: Math.round(d),
          relation: relation
        });
      }
    }

    var positive = complementary * 1.2 + analogous * 1.0 + triadic * 0.9;
    var negative = clash * 1.1;
    var raw = (positive + 0.4) / (positive + negative + 1);
    // 低饱和度整体更易和谐
    var meanSat =
      hsvs.reduce(function (s, h) {
        return s + h.s;
      }, 0) / hsvs.length;
    if (meanSat < 0.35) raw = Math.min(1, raw + 0.12);

    var score = Math.round(raw * 100) / 100;
    var harmonious = score >= 0.55;
    var lines = pairs
      .map(function (p) {
        return p.a + '–' + p.b + '：色相差 ' + p.hueDelta + '°（' + p.relation + '）';
      })
      .join('\n');

    return {
      source: 'local',
      harmonious: harmonious,
      score: score,
      summary: harmonious
        ? '本地规则判断：整体配色较和谐。'
        : '本地规则判断：存在较易冲突的色相对比，建议微调或换图/调 K。',
      details:
        '方法：HSV 色相距离启发式（互补/类似/三分）。\n' +
        '得分：' +
        score +
        '（≥0.55 视为和谐）\n' +
        '统计：互补 ' +
        complementary +
        '，类似 ' +
        analogous +
        '，三分 ' +
        triadic +
        '，冲突 ' +
        clash +
        '。\n' +
        lines
    };
  }

  function buildPrompt(clusters) {
    var list = clusters
      .map(function (c) {
        return (
          c.label +
          ': ' +
          c.hex +
          ' RGB(' +
          c.r +
          ',' +
          c.g +
          ',' +
          c.b +
          ') 像素占比权重≈' +
          c.count
        );
      })
      .join('\n');
    return (
      '你是配色顾问。请判断下列聚类主色之间的搭配是否和谐，并给出简短理由与改进建议。\n' +
      '请用中文回答，先明确结论「和谐」或「不和谐」，再写 3～6 句分析。\n' +
      '颜色列表（k=' +
      clusters.length +
      '）：\n' +
      list
    );
  }

  async function callOpenAICompatible(cfg, clusters) {
    var base = (cfg.baseUrl || '').replace(/\/$/, '');
    if (!base) throw new Error('请填写 API Base URL');
    if (!cfg.apiKey) throw new Error('请填写 API Key（仅保存在本机 localStorage）');
    var model = cfg.model || 'gpt-4o-mini';
    var url = base + '/chat/completions';

    var resp = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + cfg.apiKey
      },
      body: JSON.stringify({
        model: model,
        temperature: 0.4,
        messages: [
          {
            role: 'system',
            content: '你是专业的色彩与可视化配色顾问，回答简洁、可操作。'
          },
          { role: 'user', content: buildPrompt(clusters) }
        ]
      })
    });

    if (!resp.ok) {
      var errText = await resp.text();
      throw new Error('API HTTP ' + resp.status + '：' + errText.slice(0, 240));
    }
    var data = await resp.json();
    var text =
      (data.choices &&
        data.choices[0] &&
        data.choices[0].message &&
        data.choices[0].message.content) ||
      '';
    if (!text) throw new Error('API 返回空内容');

    var harmonious = /和谐/.test(text) && !/不和谐|不够和谐|不太和谐/.test(text);
    if (/不和谐|不够和谐|不太和谐|冲突/.test(text.slice(0, 40))) {
      harmonious = false;
    }

    return {
      source: 'llm',
      harmonious: harmonious,
      score: null,
      summary: text.split('\n')[0].slice(0, 120),
      details: text
    };
  }

  /**
   * @param {object[]} clusters
   * @param {object} cfg
   */
  async function judge(clusters, cfg) {
    cfg = cfg || loadConfig();
    if (!cfg.provider || cfg.provider === 'local' || !cfg.apiKey) {
      return analyzeLocal(clusters);
    }
    try {
      return await callOpenAICompatible(cfg, clusters);
    } catch (err) {
      var local = analyzeLocal(clusters);
      local.fallbackNote =
        'LLM 调用失败（' +
        (err && err.message ? err.message : String(err)) +
        '），已回退本地启发式。常见原因：无 Key、CORS、额度用尽。';
      return local;
    }
  }

  global.AiHarmony = {
    PROVIDERS: PROVIDERS,
    loadConfig: loadConfig,
    saveConfig: saveConfig,
    analyzeLocal: analyzeLocal,
    judge: judge
  };
})(window);
