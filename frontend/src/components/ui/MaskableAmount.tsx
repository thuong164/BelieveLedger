import { useState, useRef, useEffect } from 'react';
import { useDualMode } from '../../contexts/DualModeContext';
import { fmtVND } from '../../utils/format';

interface MaskableAmountProps {
  value?: number | null | undefined;
  amount?: number | null | undefined;
  className?: string;
  prefix?: string;
  suffix?: string;
}

export const MaskableAmount = ({
  value,
  amount,
  className = '',
  prefix = '',
  suffix = '',
}: MaskableAmountProps) => {
  const actualValue = amount !== undefined ? amount : value;
  const { isPrivacyMasked } = useDualMode();
  const [isPeeking, setIsPeeking] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startCoordsRef = useRef<{ x: number; y: number } | null>(null);

  const clearPeekTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearPeekTimer();
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!isPrivacyMasked) return;
    clearPeekTimer();
    startCoordsRef.current = { x: e.clientX, y: e.clientY };
    timerRef.current = setTimeout(() => {
      setIsPeeking(true);
    }, 450); // Nhấn giữ ~0.5s để xem nhanh
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!startCoordsRef.current || !timerRef.current) return;
    const dx = e.clientX - startCoordsRef.current.x;
    const dy = e.clientY - startCoordsRef.current.y;
    // Nếu di chuyển quá 8px (cử chỉ cuộn trang / gesture), hủy ngay timer peek
    if (dx * dx + dy * dy > 64) {
      clearPeekTimer();
      startCoordsRef.current = null;
    }
  };

  const handlePointerUp = () => {
    clearPeekTimer();
    startCoordsRef.current = null;
    setIsPeeking(false);
  };

  const shouldMask = isPrivacyMasked && !isPeeking;

  return (
    <span
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`select-none cursor-pointer font-mono tabular-nums transition-opacity duration-150 ${className} ${
        shouldMask ? 'tracking-widest opacity-80' : ''
      }`}
      title={isPrivacyMasked ? 'Đang ẩn số tiền bảo mật (Nhấn giữ 0.5s để xem nhanh)' : undefined}
      aria-label={shouldMask ? 'Số tiền được ẩn bảo mật' : `${prefix}${fmtVND(actualValue)}${suffix}`}
    >
      {shouldMask ? `${prefix}•••••••• đ${suffix}` : `${prefix}${fmtVND(actualValue)}${suffix}`}
    </span>
  );
};

export default MaskableAmount;
