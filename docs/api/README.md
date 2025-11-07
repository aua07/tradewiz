# TradeWiz API Documentation

## Overview
TradeWiz provides a comprehensive API for trade data analysis and anomaly detection. This documentation covers all available endpoints, authentication methods, and common usage patterns.

## Authentication

### API Key Authentication
```typescript
const headers = {
  'Authorization': 'Bearer YOUR_API_KEY',
  'Content-Type': 'application/json'
};
```

### Rate Limits
- Primary API Key: 1000 requests/hour
- Secondary API Key: 10 requests/hour
- Automatic key switching when primary limit is reached

## Endpoints

### Analysis API

#### POST /api/analysis/price-filter
Perform price-based anomaly detection on trade data.

Request:
```typescript
interface PriceAnalysisRequest {
  startDate: string;        // ISO 8601 format
  endDate: string;         // ISO 8601 format
  commodities: string[];   // HS codes
  partners: string[];      // Country codes
  threshold: number;       // 0-1 range
  options?: {
    includeEstimates?: boolean;
    confidenceLevel?: number;
    useHistoricalData?: boolean;
  }
}
```

Response:
```typescript
interface PriceAnalysisResponse {
  success: boolean;
  timestamp: number;
  results: {
    anomalies: Array<{
      commodity: string;
      partner: string;
      period: string;
      value: number;
      confidence: number;
      type: 'price' | 'quantity' | 'hybrid';
    }>;
    summary: {
      totalRecords: number;
      anomalyCount: number;
      averageConfidence: number;
    }
  }
}
```

#### POST /api/analysis/partner-country
Perform partner country-based anomaly detection.

Request:
```typescript
interface PartnerAnalysisRequest {
  startDate: string;
  endDate: string;
  commodities: string[];
  partners: string[];
  threshold: number;
  options?: {
    includeHistoricalTrends?: boolean;
    minimumTradeValue?: number;
  }
}
```

### Data Management

#### GET /api/data/trade-flows
Retrieve trade flow data with optional filtering.

Query Parameters:
- `startDate`: ISO date string
- `endDate`: ISO date string
- `commodities`: Comma-separated HS codes
- `partners`: Comma-separated country codes
- `page`: Page number (default: 1)
- `limit`: Records per page (default: 100)

#### POST /api/data/batch
Submit batch analysis requests.

```typescript
interface BatchRequest {
  requests: Array<{
    type: 'price-filter' | 'partner-country' | 'hybrid';
    parameters: PriceAnalysisRequest | PartnerAnalysisRequest;
  }>;
  options?: {
    parallel?: boolean;
    priority?: 'high' | 'normal' | 'low';
  }
}
```

### Error Handling

All API errors follow this format:
```typescript
interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
  };
  timestamp: number;
}
```

Common Error Codes:
- `RATE_LIMIT_EXCEEDED`: API rate limit reached
- `INVALID_PARAMETERS`: Invalid request parameters
- `UNAUTHORIZED`: Invalid or missing API key
- `DATA_NOT_FOUND`: Requested data unavailable
- `SERVICE_ERROR`: Internal service error

### Caching

The API implements a multi-layer caching strategy:
- Browser cache (IndexedDB)
- Service Worker cache
- Redis cache (server-side)

Cache headers:
```
Cache-Control: public, max-age=3600
ETag: "strong-etag-hash"
Last-Modified: timestamp
```

### WebSocket API

Real-time updates available through WebSocket connection:
```typescript
const ws = new WebSocket('wss://api.tradewiz.com/ws');

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  // Handle real-time updates
};
```

Event Types:
- `analysis.progress`: Analysis progress updates
- `data.update`: Trade data updates
- `system.notification`: System notifications

## SDKs and Client Libraries

### JavaScript/TypeScript
```typescript
import { TradeWizClient } from '@tradewiz/client';

const client = new TradeWizClient({
  apiKey: 'YOUR_API_KEY',
  options: {
    timeout: 30000,
    retries: 3
  }
});

// Example usage
const analysis = await client.analysis.priceFilter({
  startDate: '2025-01-01',
  endDate: '2025-12-31',
  commodities: ['740811', '740819'],
  partners: ['USA', 'CHN'],
  threshold: 0.85
});
```

### Python
```python
from tradewiz import TradeWizClient

client = TradeWizClient(
    api_key='YOUR_API_KEY',
    timeout=30,
    max_retries=3
)

# Example usage
analysis = client.analysis.price_filter(
    start_date='2025-01-01',
    end_date='2025-12-31',
    commodities=['740811', '740819'],
    partners=['USA', 'CHN'],
    threshold=0.85
)
```

## Webhook Integration

Configure webhooks to receive notifications:
```typescript
interface WebhookConfig {
  url: string;
  events: string[];
  secret: string;
  metadata?: Record<string, any>;
}

// Example webhook payload
interface WebhookPayload {
  event: string;
  timestamp: number;
  data: any;
  signature: string;
}
```

## Advanced Features

### Batch Processing
Optimize multiple requests using batch endpoints:
```typescript
const batchResults = await client.batch({
  requests: [
    {
      type: 'price-filter',
      parameters: { /* ... */ }
    },
    {
      type: 'partner-country',
      parameters: { /* ... */ }
    }
  ],
  options: {
    parallel: true
  }
});
```

### Data Export
Export analysis results in various formats:
```typescript
// CSV export
const csvData = await client.export.toCsv(analysisResults);

// Excel export
const excelData = await client.export.toExcel(analysisResults);

// PDF report
const pdfReport = await client.export.toPdf(analysisResults, {
  template: 'detailed',
  includeCharts: true
});
```

## Security Considerations

1. API Key Management
- Rotate keys regularly
- Use environment variables
- Never expose in client-side code

2. Rate Limiting
- Implement client-side throttling
- Monitor usage patterns
- Handle rate limit errors gracefully

3. Data Encryption
- All requests must use HTTPS
- Sensitive data is encrypted at rest
- WebSocket connections use WSS

## Best Practices

1. Error Handling
```typescript
try {
  const result = await client.analysis.priceFilter(params);
} catch (error) {
  if (error.code === 'RATE_LIMIT_EXCEEDED') {
    // Handle rate limiting
    await delay(error.retryAfter);
  }
  // Handle other errors
}
```

2. Caching Strategy
```typescript
const client = new TradeWizClient({
  apiKey: 'YOUR_API_KEY',
  cache: {
    ttl: 3600,
    invalidation: 'time-based',
    storage: 'indexeddb'
  }
});
```

3. Batch Processing
```typescript
// Optimize multiple requests
const batchClient = client.batch();
batchClient.add('price-filter', params1);
batchClient.add('partner-country', params2);
const results = await batchClient.execute();
```

## Testing

### Mock Client
```typescript
import { MockTradeWizClient } from '@tradewiz/client/testing';

const mockClient = new MockTradeWizClient({
  mockData: {
    'price-filter': { /* ... */ },
    'partner-country': { /* ... */ }
  }
});
```

### Integration Testing
```typescript
describe('TradeWiz API', () => {
  const client = new TradeWizClient({
    apiKey: process.env.TEST_API_KEY
  });

  it('should perform price analysis', async () => {
    const result = await client.analysis.priceFilter({
      // Test parameters
    });
    expect(result.success).toBe(true);
  });
});
```