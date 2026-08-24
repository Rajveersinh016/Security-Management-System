import { useMemo } from 'react';

interface QRGeneratorProps {
  value: string;
  size?: number;
}

export default function QRGenerator({ value, size = 112 }: QRGeneratorProps) {
  const cells = useMemo(() => {
    const seed = Array.from(value).reduce((sum, char) => sum + char.charCodeAt(0), 0);
    return Array.from({ length: 21 }, (_, row) =>
      Array.from({ length: 21 }, (_, col) => {
        const isCorner = (row < 7 && col < 7) || (row < 7 && col > 13) || (row > 13 && col < 7);
        const pattern = ((seed + row * 7 + col * 3) % 7) === 0;
        return isCorner ? true : pattern;
      }),
    );
  }, [value]);

  return (
    <svg width={size} height={size} viewBox="0 0 21 21" className="qr-code">
      {cells.map((row, rowIndex) =>
        row.map((active, colIndex) =>
          active ? <rect key={`${rowIndex}-${colIndex}`} x={colIndex} y={rowIndex} width={1} height={1} fill="#111827" /> : null,
        ),
      )}
    </svg>
  );
}
