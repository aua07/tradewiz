// Thin wrapper package re-exporting the existing analysis engine implementation
// This allows other workspaces to depend on @tradewiz/analysis-engine while
// we progressively migrate the implementation to TypeScript.

module.exports = require('../../analysis/analysisEngine.js');
