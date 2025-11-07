import React from 'react';
import { Card, Form } from 'react-bootstrap';
import { Select } from 'react-select';

export const FilterPanel = ({ filters, onFilterChange }) => {
  return (
    <Card>
      <Card.Header>Filters</Card.Header>
      <Card.Body>
        <Form>
          <Form.Group className="mb-3">
            <Form.Label>Date Range</Form.Label>
            <Select
              value={filters?.dateRange}
              onChange={(val) => onFilterChange('dateRange', val)}
              options={[
                { value: 'all', label: 'All Time' },
                { value: '1y', label: 'Last Year' },
                { value: '3y', label: 'Last 3 Years' },
                { value: '5y', label: 'Last 5 Years' }
              ]}
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Trade Direction</Form.Label>
            <Select
              value={filters?.direction}
              onChange={(val) => onFilterChange('direction', val)}
              options={[
                { value: 'all', label: 'All' },
                { value: 'import', label: 'Imports' },
                { value: 'export', label: 'Exports' }
              ]}
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Commodities</Form.Label>
            <Select
              isMulti
              value={filters?.commodities}
              onChange={(val) => onFilterChange('commodities', val)}
              options={[]} // Will be populated from API
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Partners</Form.Label>
            <Select
              isMulti
              value={filters?.partners}
              onChange={(val) => onFilterChange('partners', val)}
              options={[]} // Will be populated from API
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Discrepancy Level</Form.Label>
            <Select
              value={filters?.discrepancy}
              onChange={(val) => onFilterChange('discrepancy', val)}
              options={[
                { value: 'all', label: 'All' },
                { value: 'high', label: 'High (>50%)' },
                { value: 'medium', label: 'Medium (25-50%)' },
                { value: 'low', label: 'Low (<25%)' }
              ]}
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Analysis Method</Form.Label>
            <Select
              value={filters?.method}
              onChange={(val) => onFilterChange('method', val)}
              options={[
                { value: 'price-filter', label: 'Price Filter' },
                { value: 'partner-country', label: 'Partner Country' },
                { value: 'hybrid', label: 'Hybrid' }
              ]}
            />
          </Form.Group>
        </Form>
      </Card.Body>
    </Card>
  );
};