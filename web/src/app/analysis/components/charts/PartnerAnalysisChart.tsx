'use client';

import * as React from 'react';
import { Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  ChartOptions
} from 'chart.js';

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend
);

interface PartnerShare {
  partner: string;
  share: number;
}

interface PartnerAnalysisChartProps {
  data: PartnerShare[];
  title?: string;
}

export function PartnerAnalysisChart({ data, title = 'Partner Analysis' }: PartnerAnalysisChartProps) {
  const colors = [
    'rgba(75, 192, 192, 0.5)',
    'rgba(153, 102, 255, 0.5)',
    'rgba(255, 99, 132, 0.5)',
    'rgba(255, 205, 86, 0.5)',
    'rgba(54, 162, 235, 0.5)',
  ];

  const chartData = {
    labels: data.map(d => d.partner),
    datasets: [
      {
        data: data.map(d => d.share),
        backgroundColor: data.map((_, i) => colors[i % colors.length]),
        borderColor: colors.map(c => c.replace('0.5', '1')),
        borderWidth: 1,
      },
    ],
  };

  const options: ChartOptions<'doughnut'> = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: true,
        text: title,
      },
    },
  };

  return (
    <div className="w-full h-[400px] p-4">
      <Doughnut data={chartData} options={options} />
    </div>
  );
}