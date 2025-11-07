/**
 * Progress event types
 */
const ProgressEventType = {
    ANALYSIS_START: 'analysis:start',
    ANALYSIS_STEP: 'analysis:step',
    ANALYSIS_COMPLETE: 'analysis:complete',
    PRICE_STATS_START: 'priceStats:start',
    PRICE_STATS_STEP: 'priceStats:step',
    PRICE_STATS_COMPLETE: 'priceStats:complete',
    PDF_GEN_START: 'pdfGen:start',
    PDF_GEN_STEP: 'pdfGen:step',
    PDF_GEN_COMPLETE: 'pdfGen:complete'
};

/**
 * Progress event manager for long-running operations with Supabase realtime integration
 */
class ProgressManager {
    constructor() {
        this.listeners = new Map();
        this.activeOperations = new Map();
    }

    /**
     * Add a progress listener for a specific operation
     * @param {string} operationId - Unique ID for the operation
     * @param {function} callback - Function to call with progress updates
     */
    addListener(operationId, callback) {
        this.listeners.set(operationId, callback);
    }

    /**
     * Remove a progress listener
     * @param {string} operationId - Operation ID to remove listener for
     */
    removeListener(operationId) {
        this.listeners.delete(operationId);
        this.activeOperations.delete(operationId);
    }

    /**
     * Get all active operations
     * @returns {Array} Array of active operations with their status
     */
    getActiveOperations() {
        return Array.from(this.activeOperations.entries()).map(([id, data]) => ({
            id,
            ...data
        }));
    }

    /**
     * Emit a progress event for an operation
     * @param {string} operationId - Operation ID
     * @param {string} type - Event type from ProgressEventType
     * @param {Object} data - Additional event data
     */
    async emit(operationId, type, data) {
        // Local event emission
        const eventData = {
            type,
            operationId,
            timestamp: new Date(),
            ...data
        };
        
        const listener = this.listeners.get(operationId);
        if (listener) {
            listener(eventData);
        }

        // Skip Supabase integration if no operation ID
        if (!operationId) return;

        try {
            // Update active operations tracking
            if (type === ProgressEventType.ANALYSIS_START) {
                this.activeOperations.set(operationId, {
                    startTime: Date.now(),
                    status: 'in_progress',
                    progress: 0,
                    ...data
                });
            } else if (type.endsWith(':complete')) {
                this.activeOperations.delete(operationId);
            }

            // Get Supabase client (assumed to be initialized elsewhere)
            const { supabase } = require('../lib/supabaseClient');

            // Determine event status
            const status = type.endsWith(':complete') ? 'completed' :
                          type.includes('error') ? 'error' :
                          'in_progress';

            // Create event record
            const event = {
                operation_id: operationId,
                type,
                status,
                data: eventData,
                timestamp: new Date().toISOString()
            };

            // Emit to Supabase realtime channel
            await supabase
                .channel('analysis-events')
                .send({
                    type: 'broadcast',
                    event: 'analysis_update',
                    payload: event
                });

            // Store in database
            await supabase
                .from('analysis_events')
                .insert([event]);

        } catch (error) {
            console.error('Failed to emit event to Supabase:', error);
            // Continue with local event handling even if Supabase fails
        }
    }

    /**
     * Clear all progress listeners and active operations
     */
    clear() {
        this.listeners.clear();
        this.activeOperations.clear();
    }
}

// Export singleton instance
module.exports = {
    ProgressEventType,
    progressManager: new ProgressManager()
};