'use client';

import * as React from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PALETTE } from '@/lib/tokens';

export interface MonochromeSeries {
  key: string;
  label: string;
  tone: 'primary' | 'secondary' | 'muted';
  dashed?: boolean;
}

export interface MonochromeLineChartProps {
  data: Array<Record<string, number | string>>;
  xKey: string;
  series: readonly MonochromeSeries[];
  yUnit?: string;
  height?: number;
}

const STROKE_BY_TONE: Record<MonochromeSeries['tone'], string> = {
  primary: PALETTE.text,
  secondary: PALETTE.textDim,
  muted: PALETTE.textMute,
};

export function MonochromeLineChart({
  data,
  xKey,
  series,
  yUnit = '',
  height = 240,
}: MonochromeLineChartProps) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 16, bottom: 4, left: 0 }}>
          <CartesianGrid stroke={PALETTE.chartGrid} strokeDasharray="2 2" vertical={false} />
          <XAxis
            dataKey={xKey}
            stroke={PALETTE.borderStrong}
            tick={{ fill: PALETTE.textDim, fontSize: 10, fontFamily: 'var(--font-geist-mono)' }}
            tickLine={false}
          />
          <YAxis
            stroke={PALETTE.borderStrong}
            tick={{ fill: PALETTE.textDim, fontSize: 10, fontFamily: 'var(--font-geist-mono)' }}
            tickLine={false}
            width={42}
            domain={['auto', 'auto']}
          />
          <Tooltip
            cursor={{ stroke: PALETTE.borderStrong, strokeWidth: 1 }}
            contentStyle={{
              backgroundColor: PALETTE.surface2,
              border: `1px solid ${PALETTE.borderStrong}`,
              borderRadius: '6px',
              boxShadow: 'none',
              fontFamily: 'var(--font-geist-mono)',
              fontSize: '11px',
              color: PALETTE.text,
              padding: '6px 10px',
            }}
            labelStyle={{ color: PALETTE.textDim, marginBottom: '4px' }}
            formatter={(value, name) => {
              const num = typeof value === 'number' ? value.toFixed(2) : String(value ?? '');
              return [`${num}${yUnit}`, String(name)];
            }}
          />
          {series.map((s) => (
            <Line
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label}
              stroke={STROKE_BY_TONE[s.tone]}
              strokeWidth={1}
              strokeDasharray={s.dashed ? '3 3' : undefined}
              dot={false}
              activeDot={{
                r: 3,
                fill: STROKE_BY_TONE[s.tone],
                stroke: PALETTE.bg,
                strokeWidth: 1,
              }}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
