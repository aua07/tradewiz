# @tradewiz/analysis-engine

A TypeScript package for trade data analysis, including price fairness evaluation and partner country comparison methods.

## Features

- **Price Fairness Method (PFM)**: Analyzes trade prices against historical data
- **Partner Country Method (PCM)**: Compares declared values with mirror trade data
- **Unit Conversion**: Standardizes quantity units for accurate comparison
- **Currency Conversion**: Normalizes values to USD for comparison
- **Progress Tracking**: Real-time progress updates during analysis
- **Error Handling**: Comprehensive error handling and validation
- **Caching**: Built-in caching for API responses and exchange rates

## Usage

### Basic Analysis

```typescript
import { AnalysisEngine } from '@tradewiz/analysis-engine';

const engine = new AnalysisEngine({
  db: myDatabaseInstance
});

const result = await engine.analyzeInvoice({
  quantity: 1000,
  quantity_unit: 'KG',
  declared_value: 5000,
  declared_currency: 'USD',
  hs_code: '847130',
  reporter: '156'
});

console.log(result.label); // 'normal', 'suspicious', or 'highly_suspicious'
console.log(result.composite); // Composite risk score (0-1)
```

### Progress Tracking

```typescript
import { progressManager, ProgressEventType } from '@tradewiz/analysis-engine';

const operationId = 'my-analysis-123';

progressManager.subscribe(
  operationId,
  ProgressEventType.ANALYSIS_STEP,
  (event) => {
    console.log(`Progress: ${event.progress}%`);
    console.log(`Step: ${event.step}`);
    console.log(`Message: ${event.message}`);
  }
);

const result = await engine.analyzeInvoice(invoice, operationId);
```

### Unit Conversion

```typescript
import { toStandard } from '@tradewiz/analysis-engine';

const standardQuantity = toStandard(1000, 'LB');
console.log(standardQuantity);
// { value: 453.59237, unit: 'KG' }
```

### Currency Conversion

```typescript
import { CurrencyClient } from '@tradewiz/analysis-engine';

const client = new CurrencyClient();
const usdAmount = await client.convertToUSD(1000, 'EUR', '2025-11-07');
```

### UN COMTRADE Integration

```typescript
import { ComtradeClient } from '@tradewiz/analysis-engine';

const client = new ComtradeClient({
  primaryKey: 'your-primary-key',
  secondaryKey: 'your-secondary-key'
});

const records = await client.fetchRecords({
  hsCode: '847130',
  reporter: '156',
  year: 2025,
  month: 11
});
```

## API Reference

### AnalysisEngine

Main class for performing trade analysis.

#### Constructor

```typescript
constructor(config: {
  db: Database;
  appDataPath?: string;
  keys?: {
    primary?: string;
    secondary?: string;
  };
})
```

#### Methods

- `analyzeInvoice(invoice: InvoiceData, operationId?: string): Promise<AnalysisResult>`
- `pfmEngine(invoiceUnitPriceUSD: number, priceStats: PriceStats | null): Promise<PFMResult>`
- `pcmEngine(params: ComtradeOptions): Promise<PCMResult>`
- `fetchAndCachePriceStats(hsCode: string, reporter?: string, year: number, month: number, hsLevel?: number): Promise<PriceStats>`

### ComtradeClient

Client for accessing UN COMTRADE API.

#### Constructor

```typescript
constructor(config: {
  primaryKey: string | null;
  secondaryKey: string | null;
})
```

#### Methods

- `fetchRecords(options: ComtradeOptions): Promise<ComtradeRecord[]>`

### CurrencyClient

Client for currency conversion operations.

#### Constructor

```typescript
constructor()
```

#### Methods

- `getRate(date: string): Promise<RateResponse>`
- `convertToUSD(amount: number, fromCurrency?: string, date: string): Promise<number | null>`

### Unit Converter

Utility for converting between different measurement units.

#### Methods

- `toStandard(qty: number, unit?: string): StandardizedQuantity | null`

### Progress Manager

Event emitter for tracking analysis progress.

#### Methods

- `subscribe(operationId: string, eventType: ProgressEventType, handler: Function): void`
- `unsubscribe(operationId: string, eventType: ProgressEventType, handler: Function): void`
- `unsubscribeAll(operationId: string): void`

## Error Handling

The package exports three error classes:

- `ValidationError`: For input validation failures
- `ApiError`: For API-related errors
- `DataError`: For data processing errors

Example:

```typescript
import { ValidationError } from '@tradewiz/analysis-engine';

try {
  await engine.analyzeInvoice(invalidData);
} catch (err) {
  if (err instanceof ValidationError) {
    console.log('Validation failed:', err.details);
  }
}
```

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Testing

Run the test suite:

```bash
npm test
```

Run tests with coverage:

```bash
npm test -- --coverage
```

## License

This package is private and proprietary. All rights reserved.
