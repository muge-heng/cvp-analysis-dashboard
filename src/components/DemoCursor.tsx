import { useEffect, useState } from 'react';
import type { CvpParams, SliderBound } from '../data/cases';

interface DemoCursorProps {
  visible: boolean;
  targetKey: string;
  stepId: string;
  trackParam?: keyof CvpParams;
  trackValue?: number;
  trackBounds?: SliderBound;
}

export function DemoCursor({
  visible,
  targetKey,
  stepId,
  trackParam,
  trackValue,
  trackBounds,
}: DemoCursorProps) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [pulseClick, setPulseClick] = useState(false);

  // 进入新步骤时触发一次轻柔点击涟漪
  useEffect(() => {
    if (!visible) return;
    setPulseClick(true);
    const t = window.setTimeout(() => setPulseClick(false), 360);
    return () => window.clearTimeout(t);
  }, [stepId, visible]);

  // 实时计算目标元素坐标：非滑杆停靠右下角不遮挡文字；滑杆精准追踪圆点下缘
  useEffect(() => {
    if (!visible) {
      setPos(null);
      return;
    }

    const updatePosition = () => {
      const el = document.querySelector(`[data-demo-target="${targetKey}"]`);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      if (trackParam && trackValue !== undefined && trackBounds) {
        const ratio = Math.min(
          1,
          Math.max(
            0,
            (trackValue - trackBounds.min) / (trackBounds.max - trackBounds.min),
          ),
        );
        const usableWidth = Math.max(10, rect.width - 18);
        setPos({
          x: rect.left + 9 + usableWidth * ratio,
          y: rect.top + rect.height / 2 + 4,
        });
      } else {
        // 停靠在卡片/按钮右下角边缘，绝不遮挡数字或文本
        setPos({
          x: rect.right - 14,
          y: rect.bottom - 10,
        });
      }
    };

    updatePosition();
    const raf = requestAnimationFrame(updatePosition);
    window.addEventListener('resize', updatePosition);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updatePosition);
    };
  }, [visible, targetKey, stepId, trackParam, trackValue, trackBounds]);

  if (!visible || !pos) return null;

  const isTrackingSlider = Boolean(trackParam);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 z-50 pointer-events-none"
      style={{
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
        transition: isTrackingSlider
          ? 'transform 40ms linear'
          : 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      {/* 点击定位涟漪 */}
      {pulseClick && (
        <span className="absolute -top-3 -left-3 w-6 h-6 rounded-full border-2 border-blue-500/75 bg-blue-400/20 animate-ping" />
      )}

      {/* 纯净无遮挡矢量指针（已移除文字气泡，避免遮挡界面内容） */}
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        className="-translate-x-[3px] -translate-y-[2px] drop-shadow-[0_2px_6px_rgba(15,23,42,0.28)]"
      >
        <path
          d="M4.5 3.5L19.5 11.2L12.6 13.3L9.8 19.8L4.5 3.5Z"
          fill="#2563EB"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
