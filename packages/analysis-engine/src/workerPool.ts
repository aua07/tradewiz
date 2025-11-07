import { Worker } from 'worker_threads';
import { AnalysisConfig, Invoice, AnalysisResult } from './types';
import path from 'path';

export class AnalysisWorkerPool {
  private workers: Worker[] = [];
  private queue: { invoice: Invoice, resolve: Function, reject: Function }[] = [];
  private busyWorkers = new Set<Worker>();

  constructor(
    private config: AnalysisConfig,
    private poolSize: number = Math.max(1, Math.min(4, navigator.hardwareConcurrency - 1))
  ) {
    this.initializeWorkers();
  }

  private initializeWorkers() {
    for (let i = 0; i < this.poolSize; i++) {
      const worker = new Worker(
        path.join(__dirname, 'worker.js'),
        { 
          workerData: { config: this.config }
        }
      );
      
      worker.on('message', (data: { type: 'success' | 'error', result?: AnalysisResult, error?: string }) => {
        this.busyWorkers.delete(worker);
        const nextTask = this.queue.shift();
        
        if (nextTask) {
          this.processTask(worker, nextTask);
        }
      });

      worker.on('error', (error) => {
        console.error('Worker error:', error);
        this.busyWorkers.delete(worker);
      });

      this.workers.push(worker);
    }
  }

  private processTask(worker: Worker, task: { invoice: Invoice, resolve: Function, reject: Function }) {
    this.busyWorkers.add(worker);
    
    worker.once('message', (data: { type: 'success' | 'error', result?: AnalysisResult, error?: string }) => {
      if (data.type === 'success' && data.result) {
        task.resolve(data.result);
      } else {
        task.reject(new Error(data.error || 'Analysis failed'));
      }
    });

    worker.postMessage({ invoice: task.invoice });
  }

  async analyze(invoice: Invoice): Promise<AnalysisResult> {
    return new Promise((resolve, reject) => {
      const availableWorker = this.workers.find(w => !this.busyWorkers.has(w));
      
      if (availableWorker) {
        this.processTask(availableWorker, { invoice, resolve, reject });
      } else {
        this.queue.push({ invoice, resolve, reject });
      }
    });
  }

  async shutdown() {
    await Promise.all(this.workers.map(worker => worker.terminate()));
    this.workers = [];
    this.queue = [];
    this.busyWorkers.clear();
  }
}