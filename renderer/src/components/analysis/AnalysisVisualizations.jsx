import React from 'react';
import { Card } from 'react-bootstrap';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

export const AnalysisVisualizations = ({ data }) => {
  // Transform data for visualization if needed
  const chartData = data || [];

  return (
    <Card>
      <Card.Header>Analysis Results</Card.Header>
      <Card.Body>
        <div className="mb-4">
          <h5>Trade Misinvoicing Summary</h5>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="overInvoicing" fill="#8884d8" name="Over-Invoicing" />
              <Bar dataKey="underInvoicing" fill="#82ca9d" name="Under-Invoicing" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="mb-4">
          <h5>Top Trading Partners</h5>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis dataKey="partner" type="category" />
              <Tooltip />
              <Legend />
              <Bar dataKey="tradeVolume" fill="#8884d8" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="mb-4">
          <h5>Commodity Distribution</h5>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="commodity" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="value" fill="#82ca9d" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card.Body>
    </Card>
  );
};