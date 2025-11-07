import React, { useState } from 'react';
import { Card, Form, Select, Button } from 'react-bootstrap';

export const AnalysisConfig = ({ onStartAnalysis }) => {
  const [config, setConfig] = useState({
    dataSource: '',
    timeRange: '',
    partners: [],
    commodities: [],
    method: 'price-filter'
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onStartAnalysis(config);
  };

  return (
    <Card className="mb-4">
      <Card.Header>Analysis Configuration</Card.Header>
      <Card.Body>
        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-3">
            <Form.Label>Data Source</Form.Label>
            <Select
              value={config.dataSource}
              onChange={(val) => setConfig({ ...config, dataSource: val })}
              options={[
                { value: 'comtrade', label: 'UN Comtrade' },
                { value: 'local', label: 'Local Database' }
              ]}
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Time Range</Form.Label>
            <Select
              value={config.timeRange}
              onChange={(val) => setConfig({ ...config, timeRange: val })}
              options={[
                { value: '1y', label: 'Last Year' },
                { value: '2y', label: 'Last 2 Years' },
                { value: '5y', label: 'Last 5 Years' },
                { value: 'custom', label: 'Custom Range' }
              ]}
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Trading Partners</Form.Label>
            <Select
              isMulti
              value={config.partners}
              onChange={(val) => setConfig({ ...config, partners: val })}
              options={[]} // Will be populated from API
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Commodities</Form.Label>
            <Select
              isMulti
              value={config.commodities}
              onChange={(val) => setConfig({ ...config, commodities: val })}
              options={[]} // Will be populated from API
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Analysis Method</Form.Label>
            <Select
              value={config.method}
              onChange={(val) => setConfig({ ...config, method: val })}
              options={[
                { value: 'price-filter', label: 'Price Filter Method' },
                { value: 'partner-country', label: 'Partner-Country Method' },
                { value: 'hybrid', label: 'Hybrid Method' }
              ]}
            />
          </Form.Group>

          <Button type="submit" variant="primary">
            Start Analysis
          </Button>
        </Form>
      </Card.Body>
    </Card>
  );
};