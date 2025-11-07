import { EventEmitter } from 'events';
import { progressManager, ProgressEventType } from '../progressManager';

describe('progressManager', () => {
  let testOpId: string;
  let mockHandler: jest.Mock;

  beforeEach(() => {
    testOpId = 'test-op-123';
    mockHandler = jest.fn();
  });

  it('should be an instance of EventEmitter', () => {
    expect(progressManager).toBeInstanceOf(EventEmitter);
  });

  describe('emit', () => {
    it('should emit events with operation ID prefix', () => {
      const event = { message: 'Test', total: 100 };
      progressManager.subscribe(testOpId, ProgressEventType.ANALYSIS_START, mockHandler);
      
      progressManager.emit(testOpId, ProgressEventType.ANALYSIS_START, event);
      
      expect(mockHandler).toHaveBeenCalledWith(event);
    });

    it('should not emit if operation ID is undefined', () => {
      const event = { message: 'Test', total: 100 };
      progressManager.subscribe(testOpId, ProgressEventType.ANALYSIS_START, mockHandler);
      
      progressManager.emit(undefined, ProgressEventType.ANALYSIS_START, event);
      
      expect(mockHandler).not.toHaveBeenCalled();
    });
  });

  describe('subscribe', () => {
    it('should subscribe to events for specific operation', () => {
      const event = { message: 'Test', total: 100 };
      progressManager.subscribe(testOpId, ProgressEventType.ANALYSIS_START, mockHandler);
      
      progressManager.emit(testOpId, ProgressEventType.ANALYSIS_START, event);
      
      expect(mockHandler).toHaveBeenCalledWith(event);
    });

    it('should handle multiple subscribers', () => {
      const event = { message: 'Test', total: 100 };
      const handler2 = jest.fn();
      
      progressManager.subscribe(testOpId, ProgressEventType.ANALYSIS_START, mockHandler);
      progressManager.subscribe(testOpId, ProgressEventType.ANALYSIS_START, handler2);
      
      progressManager.emit(testOpId, ProgressEventType.ANALYSIS_START, event);
      
      expect(mockHandler).toHaveBeenCalledWith(event);
      expect(handler2).toHaveBeenCalledWith(event);
    });
  });

  describe('unsubscribe', () => {
    it('should unsubscribe specific handler', () => {
      const event = { message: 'Test', total: 100 };
      
      progressManager.subscribe(testOpId, ProgressEventType.ANALYSIS_START, mockHandler);
      progressManager.unsubscribe(testOpId, ProgressEventType.ANALYSIS_START, mockHandler);
      
      progressManager.emit(testOpId, ProgressEventType.ANALYSIS_START, event);
      
      expect(mockHandler).not.toHaveBeenCalled();
    });

    it('should not affect other subscribers', () => {
      const event = { message: 'Test', total: 100 };
      const handler2 = jest.fn();
      
      progressManager.subscribe(testOpId, ProgressEventType.ANALYSIS_START, mockHandler);
      progressManager.subscribe(testOpId, ProgressEventType.ANALYSIS_START, handler2);
      progressManager.unsubscribe(testOpId, ProgressEventType.ANALYSIS_START, mockHandler);
      
      progressManager.emit(testOpId, ProgressEventType.ANALYSIS_START, event);
      
      expect(mockHandler).not.toHaveBeenCalled();
      expect(handler2).toHaveBeenCalledWith(event);
    });
  });

  describe('unsubscribeAll', () => {
    it('should remove all handlers for an operation', () => {
      const event = { message: 'Test', total: 100 };
      const handler2 = jest.fn();
      
      progressManager.subscribe(testOpId, ProgressEventType.ANALYSIS_START, mockHandler);
      progressManager.subscribe(testOpId, ProgressEventType.ANALYSIS_STEP, handler2);
      
      progressManager.unsubscribeAll(testOpId);
      
      progressManager.emit(testOpId, ProgressEventType.ANALYSIS_START, event);
      progressManager.emit(testOpId, ProgressEventType.ANALYSIS_STEP, event);
      
      expect(mockHandler).not.toHaveBeenCalled();
      expect(handler2).not.toHaveBeenCalled();
    });

    it('should not affect other operations', () => {
      const otherOpId = 'other-op-456';
      const event = { message: 'Test', total: 100 };
      
      progressManager.subscribe(testOpId, ProgressEventType.ANALYSIS_START, mockHandler);
      progressManager.subscribe(otherOpId, ProgressEventType.ANALYSIS_START, mockHandler);
      
      progressManager.unsubscribeAll(testOpId);
      
      progressManager.emit(otherOpId, ProgressEventType.ANALYSIS_START, event);
      
      expect(mockHandler).toHaveBeenCalledWith(event);
    });
  });
});