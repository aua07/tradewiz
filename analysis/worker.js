// Analysis engine worker
// This runs in a separate thread to avoid blocking the main thread

const AnalysisEngine = require('../analysis/analysisEngine');
let analysisEngine = null;

self.addEventListener('message', async (e) => {
  try {
    const { type, payload, operationId } = e.data;

    switch (type) {
      case 'init':
        // Initialize the analysis engine
        analysisEngine = new AnalysisEngine({
          db: payload.db,
          appDataPath: payload.appDataPath,
          keys: payload.keys
        });
        self.postMessage({ type: 'init_complete', operationId });
        break;

      case 'analyze_invoice':
        if (!analysisEngine) {
          throw new Error('Analysis engine not initialized');
        }

        // Start analysis
        self.postMessage({ 
          type: 'analysis_start', 
          operationId,
          payload: { message: 'Starting invoice analysis...' }
        });

        // Perform analysis
        const result = await analysisEngine.analyzeInvoice(payload.invoice, operationId);

        // Send completion message
        self.postMessage({
          type: 'analysis_complete',
          operationId,
          payload: result
        });
        break;

      case 'fetch_price_stats':
        if (!analysisEngine) {
          throw new Error('Analysis engine not initialized');
        }

        // Fetch price statistics
        const stats = await analysisEngine.fetchAndCachePriceStats(
          payload.hsCode,
          payload.reporter,
          payload.year,
          payload.month,
          payload.hsLevel
        );

        self.postMessage({
          type: 'price_stats_complete',
          operationId,
          payload: stats
        });
        break;

      default:
        throw new Error(`Unknown message type: ${type}`);
    }
  } catch (error) {
    self.postMessage({
      type: 'error',
      operationId: e.data.operationId,
      payload: {
        message: error.message,
        stack: error.stack
      }
    });
  }
});