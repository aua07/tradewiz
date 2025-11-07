import { EventEmitter } from 'events';

export enum ProgressEventType {
  ANALYSIS_START = 'analysis_start',
  ANALYSIS_STEP = 'analysis_step',
  ANALYSIS_COMPLETE = 'analysis_complete',
  ANALYSIS_ERROR = 'analysis_error',
}

interface ProgressStartEvent {
  message: string;
  total: number;
}

interface ProgressStepEvent {
  step: string;
  message: string;
  progress: number;
}

interface ProgressCompleteEvent {
  message: string;
  progress: number;
}

interface ProgressErrorEvent {
  message: string;
  error: string;
}

type ProgressEvent = ProgressStartEvent | ProgressStepEvent | ProgressCompleteEvent | ProgressErrorEvent;

class ProgressManager extends EventEmitter {
  emit(operationId: string | undefined, eventType: ProgressEventType, event: ProgressEvent): boolean {
    if (!operationId) return false;
    return super.emit(`${operationId}:${eventType}`, event);
  }

  subscribe(operationId: string, eventType: ProgressEventType, handler: (event: ProgressEvent) => void): void {
    this.on(`${operationId}:${eventType}`, handler);
  }

  unsubscribe(operationId: string, eventType: ProgressEventType, handler: (event: ProgressEvent) => void): void {
    this.off(`${operationId}:${eventType}`, handler);
  }

  unsubscribeAll(operationId: string): void {
    Object.values(ProgressEventType).forEach(eventType => {
      this.removeAllListeners(`${operationId}:${eventType}`);
    });
  }
}

export const progressManager = new ProgressManager();