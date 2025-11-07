// jest.config.js
module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/test/**/*.test.js'],
  setupFilesAfterEnv: ['./test/analysis/test-setup.js'],
  collectCoverage: true,
  coverageReporters: ['text', 'lcov'],
  coverageDirectory: 'coverage',
  collectCoverageFrom: [
    'analysis/**/*.js',
    '!**/node_modules/**'
  ],
  verbose: true,
  // Timeout for tests in milliseconds
  testTimeout: 10000
};