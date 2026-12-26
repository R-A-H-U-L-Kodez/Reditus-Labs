import { type ChartPoint, defineChart } from '@tanstack/charts';
import { motion } from '@tanstack/charts/motion';
import { focusGroupAngle, polar, radialBarAngle } from '@tanstack/charts/polar';
import { tooltip } from '@tanstack/charts/tooltip';
import { Chart } from '@tanstack/react-charts/core';
import { scaleBand, scaleLinear } from 'd3-scale';
import React, { useMemo } from 'react';
import { formatCurrency } from '../../data/financeData';

export interface RadialAllocationDatum {
  id: string;
  label: string;
  pct: number;
  amount: number;
  fill: string;
}

interface RadialAllocationChartProps {
  data: RadialAllocationDatum[];
  size?: number;
  ariaLabel?: string;
}

const motionRenderer = motion({
  initial: 'always',
  transition: { type: 'spring', stiffness: 170, damping: 18, mass: 1 },
});

function rechartsPolarAngle(degrees: number) {
  return ((90 - degrees) * Math.PI) / 180;
}

function allocationMetric(datum: unknown) {
  if (!datum || typeof datum !== 'object') return undefined;
  const label = Reflect.get(datum, 'label');
  const pct = Reflect.get(datum, 'pct');
  const amount = Reflect.get(datum, 'amount');
  return typeof label === 'string' &&
    typeof pct === 'number' &&
    typeof amount === 'number' &&
    Number.isFinite(pct)
    ? { label, pct, amount }
    : undefined;
}

function allocationTooltipContent<TDatum>(points: readonly ChartPoint<TDatum>[]) {
  const point = points.find((candidate) => allocationMetric(candidate.datum));
  const metric = point && allocationMetric(point.datum);
  return metric
    ? {
        title: metric.label,
        rows: [
          {
            label: 'Share',
            value: `${metric.pct}%`,
            color: point.color,
          },
          {
            label: 'Amount',
            value: formatCurrency(metric.amount, 0),
            color: point.color,
          },
        ],
      }
    : { rows: [] };
}

export const RadialAllocationChart: React.FC<RadialAllocationChartProps> = ({
  data,
  size = 206,
  ariaLabel = 'Profit allocation radial chart',
}) => {
  const labels = useMemo(() => data.map((row) => row.label), [data]);
  const colors = useMemo(() => data.map((row) => row.fill), [data]);

  const definition = useMemo(() => {
    const startAngle = rechartsPolarAngle(0);
    const endAngle = rechartsPolarAngle(360);
    const maxDomain = 100;
    const backgroundRows = data.map((row) => ({
      ...row,
      background: maxDomain,
    }));

    return defineChart(
      {
        renderer: motionRenderer,
        motion: {
          transition: { type: 'spring', stiffness: 170, damping: 18, mass: 1 },
        },
        marks: [
          polar({
            radiusRatio: 1,
            startAngle,
            endAngle,
            scales: {
              angle: { scale: scaleLinear().domain([0, maxDomain]) },
              radius: {
                scale: scaleBand<string>().domain(labels).paddingInner(0.24),
                range: [28, Math.round(size * 0.44)],
              },
            },
            guides: [],
            marks: [
              radialBarAngle(backgroundRows, {
                id: 'radial-backgrounds',
                angle: 'background',
                radius: 'label',
                key: 'label',
                cornerRadius: 'full',
                fill: 'var(--allocation-track)',
              }),
              radialBarAngle(data, {
                id: 'radial-values',
                angle: 'pct',
                radius: 'label',
                key: 'label',
                cornerRadius: 'full',
                fill: (row) => row.fill,
              }),
            ],
          }),
        ],
        scales: {
          x: null,
          y: null,
        },
        color: { domain: labels, range: colors },
        margin: 0,
      },
      {
        focus: focusGroupAngle,
        keyboard: false,
        tooltip: {
          use: tooltip,
          motion: { type: 'spring', stiffness: 170, damping: 18 },
          className:
            'font-sans rounded-xl px-3 py-2 text-[12px] shadow-lg backdrop-blur-md border border-[var(--allocation-popover-border)] bg-[var(--allocation-popover-bg)] text-[var(--allocation-popover-fg)]',
          anchor: 'group-center',
          placement: 'auto',
          sort: 'color-domain',
          content: (points) => allocationTooltipContent(points),
        },
      }
    );
  }, [data, labels, colors, size]);

  return (
    <div
      className="mx-auto flex aspect-square items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <Chart
        definition={definition}
        renderer={motionRenderer}
        initialWidth={size}
        height={size}
        ariaLabel={ariaLabel}
      />
    </div>
  );
};
