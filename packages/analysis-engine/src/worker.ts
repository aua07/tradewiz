import { parentPort, workerData } from 'worker_threads';
import { AnalysisEngine } from './analysisEngine';
import { Invoice } from './types';

if (parentPort) {
  const engine = new AnalysisEngine(workerData.config);
  
  parentPort.on('message', async (data: { invoice: Invoice, operationId?: string }) => {
    try {
      const result = await engine.analyzeInvoice(data.invoice, data.operationId);
      parentPort?.postMessage({ type: 'success', result });
    } catch (error) {
      parentPort?.postMessage({ 
        type: 'error', 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
    }
  });
}