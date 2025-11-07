// Test environment setup
process.env.NODE_ENV = 'test';
process.env.UN_COMTRADE_PRIMARY_KEY = '1578a0e24cfa43dc955fa1e6b0349170';
process.env.UN_COMTRADE_SECONDARY_KEY = 'cb62eaf5384f4d90a142e1514c32eaf7';

// Mock electron IPC
const mockIpc = {
  on: jest.fn(),
  send: jest.fn()
};

global.window = {
  api: mockIpc
};

// Setup global logger
const Logger = require('../analysis/logger');
const path = require('path');
const os = require('os');
global.logger = new Logger(path.join(os.tmpdir(), 'tradewiz-test'));