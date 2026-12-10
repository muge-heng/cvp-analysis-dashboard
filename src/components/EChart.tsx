import { useEffect, useRef } from 'react';
import * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';

interface EChartProps {
  option: EChartsOption;
  /** 当结构或子视图模式变化时改变此 key，触发平滑系列替换而非整图销毁闪烁 */
  replaceKey?: string;
  className?: string;
}

export function EChart({
  option,
  replaceKey = 'default',
  className = 'w-full h-[360px]',
}: EChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const prevReplaceKeyRef = useRef<string>(replaceKey);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = echarts.init(el, undefined, { renderer: 'canvas' });
    chartRef.current = chart;

    const observer = new ResizeObserver(() => {
      chart.resize();
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!chartRef.current) return;
    const structureChanged = prevReplaceKeyRef.current !== replaceKey;
    prevReplaceKeyRef.current = replaceKey;

    if (structureChanged) {
      chartRef.current.setOption(option, {
        replaceMerge: ['series'],
        lazyUpdate: false,
      });
    } else {
      chartRef.current.setOption(option, {
        notMerge: false,
        lazyUpdate: false,
      });
    }
  }, [option, replaceKey]);

  return <div ref={containerRef} className={className} />;
}
