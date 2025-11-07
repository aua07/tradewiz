'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { AnalysisForm } from './components/AnalysisForm';
import { AnalysisResults } from './components/AnalysisResults';
import { useAnalysis } from './hooks/useAnalysis';

export default function AnalysisPage() {
  const [selectedTab, setSelectedTab] = React.useState<'price' | 'quantity' | 'partner'>('price');
  const { isLoading, error, results, runAnalysis } = useAnalysis();

  const handleAnalyze = async (formData: any) => {
    await runAnalysis({
      ...formData,
      type: selectedTab
    });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Analysis Configuration</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={selectedTab} onValueChange={setSelectedTab}>
            <TabsList>
              <TabsTrigger value="price">Price Analysis</TabsTrigger>
              <TabsTrigger value="quantity">Quantity Analysis</TabsTrigger>
              <TabsTrigger value="partner">Partner Analysis</TabsTrigger>
            </TabsList>

            <TabsContent value="price" className="space-y-4">
              <AnalysisForm
                onSubmit={handleAnalyze}
                isLoading={isLoading}
                defaultValues={{
                  year: new Date().getFullYear().toString(),
                  threshold: '20',
                }}
              />
            </TabsContent>

            <TabsContent value="quantity" className="space-y-4">
              <AnalysisForm
                onSubmit={handleAnalyze}
                isLoading={isLoading}
                defaultValues={{
                  year: new Date().getFullYear().toString(),
                  threshold: '50',
                }}
              />
            </TabsContent>

            <TabsContent value="partner" className="space-y-4">
              <AnalysisForm
                onSubmit={handleAnalyze}
                isLoading={isLoading}
                defaultValues={{
                  year: new Date().getFullYear().toString(),
                  threshold: '30',
                }}
              />
            </TabsContent>

            <div className="mt-6">
              <Button 
                onClick={() => document.forms[0].requestSubmit()}
                disabled={isLoading}
              >
                {isLoading ? 'Analyzing...' : 'Start Analysis'}
              </Button>
            </div>
          </Tabs>
        </CardContent>
      </Card>

      <AnalysisResults
        results={results}
        isLoading={isLoading}
        error={error}
      />
    </div>
  );
}