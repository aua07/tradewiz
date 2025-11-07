const RotatingLogger = require('./RotatingLogger');
const { LogLevel } = require('./logLevels');

class Logger extends RotatingLogger {
    constructor(appDataPath, config = {}) {
        super(appDataPath, config);
    }
}

module.exports = Logger;
