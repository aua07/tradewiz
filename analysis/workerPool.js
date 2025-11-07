// WorkerPool manages a pool of Web Workers for parallel analysis processing
class WorkerPool {
  constructor(size = navigator.hardwareConcurrency || 4) {
    this.size = size;
    this.workers = [];
    this.taskQueue = [];
    this.activeWorkers = new Map();
    this.initialize();
  }

  initialize() {
    for (let i = 0; i < this.size; i++) {
      const worker = new Worker(new URL('./worker.js', import.meta.url));
      worker.id = i;
      worker.busy = false;

      worker.onmessage = (e) => {
        const { type, operationId, payload } = e.data;

        // Handle worker responses
        if (type === 'error') {
          this.rejectTask(operationId, new Error(payload.message));
        } else {
          this.resolveTask(operationId, { type, payload });
        }

        // Mark worker as available and process next task
        this.markWorkerAsAvailable(worker);
        this.processNextTask();
      };

      worker.onerror = (error) => {
        console.error(`Worker ${worker.id} error:`, error);
        this.markWorkerAsAvailable(worker);
        this.processNextTask();
      };

      this.workers.push(worker);
    }
  }

  async submitTask(type, payload) {
    return new Promise((resolve, reject) => {
      const operationId = crypto.randomUUID();
      const task = { type, payload, operationId, resolve, reject };

      this.taskQueue.push(task);
      this.processNextTask();
    });
  }

  processNextTask() {
    if (this.taskQueue.length === 0) return;

    const availableWorker = this.workers.find(w => !w.busy);
    if (!availableWorker) return;

    const task = this.taskQueue.shift();
    this.assignTaskToWorker(availableWorker, task);
  }

  assignTaskToWorker(worker, task) {
    const { type, payload, operationId } = task;
    
    worker.busy = true;
    this.activeWorkers.set(operationId, {
      worker,
      task,
      startTime: Date.now()
    });

    worker.postMessage({ type, payload, operationId });
  }

  markWorkerAsAvailable(worker) {
    worker.busy = false;
  }

  resolveTask(operationId, result) {
    const { task } = this.activeWorkers.get(operationId) || {};
    if (task) {
      task.resolve(result);
      this.activeWorkers.delete(operationId);
    }
  }

  rejectTask(operationId, error) {
    const { task } = this.activeWorkers.get(operationId) || {};
    if (task) {
      task.reject(error);
      this.activeWorkers.delete(operationId);
    }
  }

  getActiveWorkers() {
    return Array.from(this.activeWorkers.entries()).map(([operationId, { worker, task, startTime }]) => ({
      workerId: worker.id,
      operationId,
      taskType: task.type,
      duration: Date.now() - startTime
    }));
  }

  terminate() {
    this.workers.forEach(worker => worker.terminate());
    this.workers = [];
    this.taskQueue = [];
    this.activeWorkers.clear();
  }
}

// Export singleton instance
const workerPool = new WorkerPool();
export default workerPool;