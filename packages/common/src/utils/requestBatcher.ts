import { BatchOptions, BatchRequest, RequestPriority } from './types';

class RequestBatcher {
  private batchQueue: Map<RequestPriority, BatchRequest[]>;
  private batchSize: number;
  private maxBatchSize: number;
  private minBatchSize: number;
  private processingInterval: number;
  private timer: NodeJS.Timeout | null;

  constructor(options: BatchOptions = {}) {
    this.batchQueue = new Map([
      ['high', []],
      ['normal', []],
      ['low', []]
    ]);
    this.batchSize = options.batchSize || 10;
    this.maxBatchSize = options.maxBatchSize || 50;
    this.minBatchSize = options.minBatchSize || 5;
    this.processingInterval = options.processingInterval || 100;
    this.timer = null;
  }

  public async add<T>(request: BatchRequest, priority: RequestPriority = 'normal'): Promise<T> {
    return new Promise((resolve, reject) => {
      const queue = this.batchQueue.get(priority) || [];
      queue.push({ ...request, resolve, reject });
      this.batchQueue.set(priority, queue);

      this.scheduleProcessing();
    });
  }

  private scheduleProcessing(): void {
    if (this.timer === null) {
      this.timer = setTimeout(() => this.processBatch(), this.processingInterval);
    }
  }

  private async processBatch(): Promise<void> {
    this.timer = null;
    const allRequests = this.getAllRequests();
    
    if (allRequests.length === 0) return;

    // Adjust batch size based on queue length
    this.adjustBatchSize(allRequests.length);

    const batches = this.createBatches(allRequests);
    
    for (const batch of batches) {
      try {
        const results = await this.executeBatch(batch);
        this.distributeBatchResults(batch, results);
      } catch (error) {
        this.handleBatchError(batch, error);
      }
    }

    // Process remaining requests if any
    if (this.hasRemainingRequests()) {
      this.scheduleProcessing();
    }
  }

  private getAllRequests(): BatchRequest[] {
    const priorities: RequestPriority[] = ['high', 'normal', 'low'];
    const requests: BatchRequest[] = [];

    for (const priority of priorities) {
      const queue = this.batchQueue.get(priority) || [];
      requests.push(...queue);
      this.batchQueue.set(priority, []);
    }

    return requests;
  }

  private adjustBatchSize(queueLength: number): void {
    if (queueLength > this.batchSize * 2) {
      this.batchSize = Math.min(this.batchSize * 1.5, this.maxBatchSize);
    } else if (queueLength < this.batchSize / 2) {
      this.batchSize = Math.max(this.batchSize * 0.75, this.minBatchSize);
    }
  }

  private createBatches(requests: BatchRequest[]): BatchRequest[][] {
    const batches: BatchRequest[][] = [];
    for (let i = 0; i < requests.length; i += this.batchSize) {
      batches.push(requests.slice(i, i + this.batchSize));
    }
    return batches;
  }

  private async executeBatch(batch: BatchRequest[]): Promise<any[]> {
    // Implement actual batch execution logic here
    return Promise.all(batch.map(request => request.execute()));
  }

  private distributeBatchResults(batch: BatchRequest[], results: any[]): void {
    batch.forEach((request, index) => {
      request.resolve(results[index]);
    });
  }

  private handleBatchError(batch: BatchRequest[], error: any): void {
    batch.forEach(request => {
      request.reject(error);
    });
  }

  private hasRemainingRequests(): boolean {
    return Array.from(this.batchQueue.values()).some(queue => queue.length > 0);
  }
}