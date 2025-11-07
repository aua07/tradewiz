import { ProgressManager } from '../progressManager';

describe('Progress Manager', () => {
  let progressManager;
  let mockCallback;

  beforeEach(() => {
    mockCallback = jest.fn();
    progressManager = new ProgressManager();
    progressManager.on('progress', mockCallback);
  });

  describe('Progress Tracking', () => {
    test('tracks overall progress', () => {
      progressManager.start({ total: 100 });
      progressManager.update(50);
      
      expect(mockCallback).toHaveBeenLastCalledWith({
        current: 50,
        total: 100,
        percentage: 50
      });
    });

    test('handles multiple stages', () => {
      progressManager.start({
        stages: ['load', 'process', 'save'],
        total: 100
      });
      
      progressManager.updateStage('load', 100);
      expect(mockCallback).toHaveBeenLastCalledWith(
        expect.objectContaining({
          stage: 'load',
          percentage: 33.33
        })
      );
      
      progressManager.updateStage('process', 50);
      expect(mockCallback).toHaveBeenLastCalledWith(
        expect.objectContaining({
          stage: 'process',
          percentage: 50
        })
      );
    });
  });

  describe('Time Estimation', () => {
    test('estimates remaining time', () => {
      jest.useFakeTimers();
      
      progressManager.start({ total: 100 });
      progressManager.update(25);
      
      jest.advanceTimersByTime(5000); // 5 seconds
      
      const lastCall = mockCallback.mock.calls[mockCallback.mock.calls.length - 1][0];
      expect(lastCall).toHaveProperty('estimatedTimeRemaining');
      expect(lastCall.estimatedTimeRemaining).toBeGreaterThan(0);
      
      jest.useRealTimers();
    });

    test('updates completion time', () => {
      progressManager.start({ total: 100 });
      progressManager.update(100);
      
      const lastCall = mockCallback.mock.calls[mockCallback.mock.calls.length - 1][0];
      expect(lastCall).toHaveProperty('completedAt');
      expect(lastCall.percentage).toBe(100);
    });
  });

  describe('Status Updates', () => {
    test('provides status messages', () => {
      progressManager.start({ total: 100 });
      progressManager.updateStatus('Processing data...');
      
      expect(mockCallback).toHaveBeenLastCalledWith(
        expect.objectContaining({
          status: 'Processing data...'
        })
      );
    });

    test('handles error states', () => {
      progressManager.start({ total: 100 });
      progressManager.error('Processing failed');
      
      expect(mockCallback).toHaveBeenLastCalledWith(
        expect.objectContaining({
          error: 'Processing failed',
          status: 'error'
        })
      );
    });
  });

  describe('Event Handling', () => {
    test('emits start event', () => {
      const startCallback = jest.fn();
      progressManager.on('start', startCallback);
      
      progressManager.start({ total: 100 });
      expect(startCallback).toHaveBeenCalled();
    });

    test('emits complete event', () => {
      const completeCallback = jest.fn();
      progressManager.on('complete', completeCallback);
      
      progressManager.start({ total: 100 });
      progressManager.update(100);
      
      expect(completeCallback).toHaveBeenCalled();
    });

    test('emits error event', () => {
      const errorCallback = jest.fn();
      progressManager.on('error', errorCallback);
      
      progressManager.error('Test error');
      expect(errorCallback).toHaveBeenCalledWith('Test error');
    });
  });

  describe('Progress Calculation', () => {
    test('handles weighted progress', () => {
      progressManager.start({
        stages: [
          { name: 'load', weight: 2 },
          { name: 'process', weight: 5 },
          { name: 'save', weight: 1 }
        ]
      });
      
      progressManager.updateStage('load', 100);
      const weightedProgress = mockCallback.mock.calls[mockCallback.mock.calls.length - 1][0].percentage;
      expect(weightedProgress).toBeCloseTo(25); // (2 / 8) * 100
    });
  });
});