/**
 * ECharts 图表：饼图 / 柱状图 / 玫瑰图
 */
(function (global) {
  'use strict';

  var chart = null;

  function ensureChart(dom) {
    if (!chart) {
      chart = echarts.init(dom);
      window.addEventListener('resize', function () {
        if (chart) chart.resize();
      });
      if (typeof ResizeObserver !== 'undefined') {
        var ro = new ResizeObserver(function () {
          if (chart) chart.resize();
        });
        ro.observe(dom);
      }
    }
    return chart;
  }

  function palette(clusters) {
    return clusters.map(function (c) {
      return c.hex;
    });
  }

  function buildOption(clusters, chartType) {
    var names = clusters.map(function (c) {
      return c.label + ' ' + c.hex;
    });
    var values = clusters.map(function (c) {
      return c.count;
    });
    var colors = palette(clusters);

    var base = {
      color: colors,
      backgroundColor: 'transparent',
      tooltip: {
        trigger: chartType === 'bar' ? 'axis' : 'item',
        formatter: function (params) {
          var p = Array.isArray(params) ? params[0] : params;
          var idx = p.dataIndex;
          var cl = clusters[idx];
          if (!cl) return p.name;
          return (
            cl.label +
            '<br/>均值色：' +
            cl.hex +
            ' (RGB ' +
            cl.r +
            ',' +
            cl.g +
            ',' +
            cl.b +
            ')<br/>像素数：' +
            cl.count
          );
        }
      },
      legend: {
        type: 'scroll',
        bottom: 0,
        textStyle: { color: '#3a4450', fontSize: 12 }
      }
    };

    if (chartType === 'bar') {
      return Object.assign({}, base, {
        grid: { left: 48, right: 24, top: 32, bottom: 64 },
        xAxis: {
          type: 'category',
          data: names,
          axisLabel: { color: '#3a4450', interval: 0, rotate: clusters.length > 6 ? 28 : 0 }
        },
        yAxis: {
          type: 'value',
          name: '像素数',
          nameTextStyle: { color: '#5a6570' },
          axisLabel: { color: '#5a6570' },
          splitLine: { lineStyle: { color: 'rgba(58,68,80,0.12)' } }
        },
        series: [
          {
            type: 'bar',
            data: values.map(function (v, i) {
              return {
                value: v,
                itemStyle: {
                  color: colors[i],
                  borderRadius: [4, 4, 0, 0]
                }
              };
            }),
            barMaxWidth: 48,
            label: {
              show: true,
              position: 'top',
              color: '#3a4450',
              fontSize: 11
            }
          }
        ]
      });
    }

    var roseType = chartType === 'rose' ? 'area' : undefined;
    return Object.assign({}, base, {
      series: [
        {
          type: 'pie',
          radius: chartType === 'rose' ? ['18%', '62%'] : ['36%', '64%'],
          center: ['50%', '46%'],
          roseType: roseType,
          itemStyle: {
            borderRadius: 4,
            borderColor: '#f3f5f7',
            borderWidth: 2
          },
          label: {
            color: '#3a4450',
            formatter: '{b}\n{c} ({d}%)'
          },
          data: clusters.map(function (c) {
            return {
              name: c.label + ' ' + c.hex,
              value: c.count,
              itemStyle: { color: c.hex }
            };
          })
        }
      ]
    });
  }

  function render(dom, clusters, chartType) {
    var inst = ensureChart(dom);
    if (!clusters || !clusters.length) {
      inst.clear();
      inst.setOption({
        title: {
          text: '暂无聚类结果',
          left: 'center',
          top: 'middle',
          textStyle: { color: '#8a94a0', fontSize: 14, fontWeight: 400 }
        }
      });
    } else {
      inst.setOption(buildOption(clusters, chartType || 'pie'), true);
    }
    requestAnimationFrame(function () {
      if (chart) chart.resize();
    });
  }

  function dispose() {
    if (chart) {
      chart.dispose();
      chart = null;
    }
  }

  global.ClusterCharts = {
    render: render,
    dispose: dispose
  };
})(window);
