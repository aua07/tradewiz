class MockWebContents {
    constructor() {
        this.on = jest.fn();
        this.send = jest.fn();
        this.openDevTools = jest.fn();
    }
}

class MockBrowserWindow {
    constructor(opts) {
        this.opts = opts;
        this.webContents = new MockWebContents();
        this.loadURL = jest.fn();
        this.loadFile = jest.fn();
    }
}

const ipcMain = {
    handle: jest.fn(),
    on: jest.fn()
};

const app = {
    on: jest.fn(),
    whenReady: jest.fn(),
    quit: jest.fn(),
    getPath: jest.fn(name => `/mock/${name}`),
    isPackaged: false
};

const BrowserWindow = jest.fn().mockImplementation(opts => new MockBrowserWindow(opts));

module.exports = {
    app,
    BrowserWindow,
    ipcMain
};