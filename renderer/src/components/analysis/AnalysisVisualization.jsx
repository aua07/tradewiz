import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Chart } from 'react-chartjs-2';
import { Plot } from '@observablehq/plot';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
);

export function AnalysisVisualization({ data }) {
  const d3Container = useRef(null);
  const plotContainer = useRef(null);
  const [chartData, setChartData] = useState(null);

  useEffect(() => {
    if (data && d3Container.current) {
      // Clear previous visualization
      d3.select(d3Container.current).selectAll('*').remove();

      // Create price distribution visualization using D3.js
      const margin = { top: 20, right: 20, bottom: 30, left: 40 };
      const width = 600 - margin.left - margin.right;
      const height = 400 - margin.top - margin.bottom;

      const svg = d3.select(d3Container.current)
        .append('svg')
        .attr('width', width + margin.left + margin.right)
        .attr('height', height + margin.top + margin.bottom)
        .append('g')
        .attr('transform', `translate(${margin.left},${margin.top})`);

      // Create histogram data
      const histogram = d3.histogram()
        .domain(d3.extent(data.unitValues))
        .thresholds(20);

      const bins = histogram(data.unitValues);

      // Set up scales
      const x = d3.scaleLinear()
        .domain([bins[0].x0, bins[bins.length - 1].x1])
        .range([0, width]);

      const y = d3.scaleLinear()
        .domain([0, d3.max(bins, d => d.length)])
        .range([height, 0]);

      // Draw bars
      svg.selectAll('rect')
        .data(bins)
        .enter()
        .append('rect')
        .attr('x', d => x(d.x0))
        .attr('width', d => Math.max(0, x(d.x1) - x(d.x0) - 1))
        .attr('y', d => y(d.length))
        .attr('height', d => height - y(d.length))
        .style('fill', '#4299e1');

      // Add axes
      svg.append('g')
        .attr('transform', `translate(0,${height})`)
        .call(d3.axisBottom(x));

      svg.append('g')
        .call(d3.axisLeft(y));

      // Add labels
      svg.append('text')
        .attr('class', 'x label')
        .attr('text-anchor', 'middle')
        .attr('x', width / 2)
        .attr('y', height + margin.bottom)
        .text('Unit Price (USD)');

      svg.append('text')
        .attr('class', 'y label')
        .attr('text-anchor', 'middle')
        .attr('x', -height / 2)
        .attr('y', -margin.left)
        .attr('dy', '.75em')
        .attr('transform', 'rotate(-90)')
        .text('Frequency');
    }
  }, [data]);

  useEffect(() => {
    if (data && plotContainer.current) {
      // Clear previous plot
      plotContainer.current.innerHTML = '';

      // Create box plot using Observable Plot
      const plot = Plot.plot({
        width: 600,
        height: 200,
        y: { grid: true },
        marks: [
          Plot.boxplot(data.unitValues, {
            y: "value",
            fill: "#4299e1",
            stroke: "#2b6cb0"
          })
        ]
      });

      plotContainer.current.appendChild(plot);
    }
  }, [data]);

  useEffect(() => {
    if (data) {
      // Prepare data for Chart.js
      const timestamps = data.history.map(h => new Date(h.timestamp).toLocaleDateString());
      setChartData({
        labels: timestamps,
        datasets: [
          {
            label: 'Median Price',
            data: data.history.map(h => h.median),
            borderColor: '#4299e1',
            tension: 0.1
          },
          {
            label: 'Price Range',
            data: data.history.map(h => ({
              x: new Date(h.timestamp).toLocaleDateString(),
              y: h.median,
              yMin: h.p25,
              yMax: h.p75
            })),
            backgroundColor: 'rgba(66, 153, 225, 0.2)',
            borderColor: '#4299e1',
            fill: true
          }
        ]
      });
    }
  }, [data]);

  return (
    <div className="space-y-8">
      {/* Price Distribution (D3.js) */}
      <div className="bg-white rounded-lg shadow p-4">
        <h3 className="text-lg font-semibold mb-4">Price Distribution</h3>
        <div ref={d3Container} className="d3-container" />
      </div>

      {/* Box Plot (Observable Plot) */}
      <div className="bg-white rounded-lg shadow p-4">
        <h3 className="text-lg font-semibold mb-4">Price Range Analysis</h3>
        <div ref={plotContainer} className="plot-container" />
      </div>

      {/* Price History (Chart.js) */}
      {chartData && (
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="text-lg font-semibold mb-4">Price History</h3>
          <div className="h-64">
            <Chart
              type="line"
              data={chartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                  y: {
                    beginAtZero: false
                  }
                }
              }}
            />
          </div>
        </div>
      )}

      {/* Statistics */}
      <div className="bg-white rounded-lg shadow p-4">
        <h3 className="text-lg font-semibold mb-4">Summary Statistics</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <div className="text-sm text-gray-500">Median</div>
            <div className="text-xl font-bold">${data?.median?.toFixed(2)}</div>
          </div>
          <div>
            <div className="text-sm text-gray-500">Average</div>
            <div className="text-xl font-bold">${data?.mean?.toFixed(2)}</div>
          </div>
          <div>
            <div className="text-sm text-gray-500">Standard Deviation</div>
            <div className="text-xl font-bold">${data?.stddev?.toFixed(2)}</div>
          </div>
          <div>
            <div className="text-sm text-gray-500">Sample Size</div>
            <div className="text-xl font-bold">{data?.sample_count}</div>
          </div>
        </div>
      </div>
    </div>
  );
}