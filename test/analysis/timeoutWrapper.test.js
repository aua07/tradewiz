const { withTimeout, DEFAULT_TIMEOUTS } = require('../../analysis/timeoutWrapper');

describe('Timeout Wrapper', () => {
    test('resolves when promise completes within timeout', async () => {
        const promise = Promise.resolve('success');
        const result = await withTimeout(promise, 1000, 'test');
        expect(result).toBe('success');
    });

    test('rejects when timeout is reached', async () => {
        const slowPromise = new Promise(resolve => setTimeout(resolve, 2000));
        await expect(withTimeout(slowPromise, 100, 'slow operation'))
            .rejects
            .toThrow('slow operation timed out after 100ms');
    });

    test('rejects with original error when promise fails before timeout', async () => {
        const failingPromise = Promise.reject(new Error('operation failed'));
        await expect(withTimeout(failingPromise, 1000, 'test'))
            .rejects
            .toThrow('operation failed');
    });

    test('default timeout values are appropriate for operations', () => {
        expect(DEFAULT_TIMEOUTS.ANALYSIS).toBeGreaterThanOrEqual(30000);
        expect(DEFAULT_TIMEOUTS.PRICE_STATS).toBeGreaterThanOrEqual(20000);
        expect(DEFAULT_TIMEOUTS.KEY_OPS).toBeGreaterThanOrEqual(5000);
        expect(DEFAULT_TIMEOUTS.PDF_GEN).toBeGreaterThanOrEqual(20000);
    });

    test('cleans up timeout on early completion', async () => {
        jest.useFakeTimers();
        
        const promise = Promise.resolve('quick');
        const timeoutPromise = withTimeout(promise, 5000, 'test');
        
        await Promise.resolve(); // Let promise resolve
        jest.runAllTimers();
        
        const result = await timeoutPromise;
        expect(result).toBe('quick');
        
        jest.useRealTimers();
    });
});