import React, { useState, useEffect } from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import { AnalysisConfig } from './AnalysisConfig';
import { AnalysisVisualizations } from './AnalysisVisualizations';
import { FilterPanel } from './FilterPanel';
import { analysisEngine } from '../../analysis/analysisEngine';
import { logger } from '../../analysis/logger';

export const Analysis = () => {
  const [analysisResults, setAnalysisResults] = useState(null);
  const [filters, setFilters] = useState({
    dateRange: null,
    direction: null,
    commodities: [],
    partners: [],
    discrepancy: null,
    method: null
  });
  const [loading, setLoading] = useState(false);

  const handleStartAnalysis = async (config) => {
    try {
      setLoading(true);
      logger.info('Starting analysis with config:', config);
      
      // Run the analysis
      const results = await analysisEngine.analyze({
        ...config,
        filters
      });
      
      setAnalysisResults(results);
      logger.info('Analysis completed successfully');
    } catch (error) {
      logger.error('Analysis failed:', error);
      // TODO: Show error notification
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (filterType, value) => {
    setFilters(prev => ({
      ...prev,
      [filterType]: value
    }));
  };

  useEffect(() => {
    if (analysisResults && filters) {
      // Apply filters to results if needed
      // This could be moved to a separate function for clarity
      const filteredResults = analysisEngine.applyFilters(analysisResults, filters);
      setAnalysisResults(filteredResults);
    }
  }, [filters]);

  return (
    <Container fluid>
      <Row>
        <Col md={3}>
          <FilterPanel 
            filters={filters}
            onFilterChange={handleFilterChange}
          />
        </Col>
        <Col md={9}>
          <AnalysisConfig 
            onStartAnalysis={handleStartAnalysis}
          />
          {analysisResults && (
            <AnalysisVisualizations 
              data={analysisResults}
            />
          )}
        </Col>
      </Row>
    </Container>
  );
};