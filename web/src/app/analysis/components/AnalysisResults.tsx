'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PriceAnalysisChart } from './charts/PriceAnalysisChart';
import { QuantityAnalysisChart } from './charts/QuantityAnalysisChart';
import { PartnerAnalysisChart } from './charts/PartnerAnalysisChart';

interface AnalysisResultsProps {
  results: any | null; // TODO: Add proper type
  isLoading: boolean;
  error: Error | null;
}

export function AnalysisResults({ results, isLoading, error }: AnalysisResultsProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Analysis Results</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Error</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-red-500">
            {error.message}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!results) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Analysis Results</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground">
            Configure and run analysis to see results
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Analysis Results</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-4">
          {results.type === 'price' && (
            <PriceAnalysisChart
              data={results.data}
              title={`Price Analysis for ${results.product} in ${results.country}`}
            />
          )}
          {results.type === 'quantity' && (
            <QuantityAnalysisChart
              data={results.data}
              title={`Quantity Analysis for ${results.product} in ${results.country}`}
            />
          )}
          {results.type === 'partner' && (
            <PartnerAnalysisChart
              data={results.data}
              title={`Partner Analysis for ${results.product}`}
            />
          )}
          <div className="bg-muted p-4 rounded-lg overflow-auto">
            <pre className="text-sm">
              {JSON.stringify(results, null, 2)}
            </pre>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}