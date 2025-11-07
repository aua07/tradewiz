'use client';

import * as React from 'react';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ChartOptions
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

interface QuantityDataPoint {
  partner: string;
  quantity: number;
  average: number;
}

interface QuantityAnalysisChartProps {
  data: QuantityDataPoint[];
  title?: string;
}

export function QuantityAnalysisChart({ data, title = 'Quantity Analysis' }: QuantityAnalysisChartProps) {
  const chartData = {
    labels: data.map(d => d.partner),
    datasets: [
      {
        label: 'Quantity',
        data: data.map(d => d.quantity),
        backgroundColor: 'rgba(75, 192, 192, 0.5)',
        borderColor: 'rgb(75, 192, 192)',
        borderWidth: 1,
      },
      {
        label: 'Average',
        data: data.map(d => d.average),
        backgroundColor: 'rgba(153, 102, 255, 0.5)',
        borderColor: 'rgb(153, 102, 255)',
        borderWidth: 1,
      },
    ],
  };

  const options: ChartOptions<'bar'> = {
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
    scales: {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: 'Quantity',
        },
      },
    },
  };

  return (
    <div className="w-full h-[400px] p-4">
      <Bar data={chartData} options={options} />
    </div>
  );
}