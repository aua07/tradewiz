jest.mock('electron');
jest.mock('../analysis/ipc-handlers');
jest.mock('../analysis/logger');
jest.mock('../analysis/db');
jest.mock('../analysis/secureStore');
jest.mock('../analysis/analysisEngine');

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const handlers = require('../analysis/ipc-handlers');
const Logger = require('../analysis/logger');
const DB = require('../analysis/db');
const SecureStore = require('../analysis/secureStore');
const AnalysisEngine = require('../analysis/analysisEngine');

describe('Main Process', () => {
    let loggerInstance;
    let dbInstance;

    beforeEach(() => {
        // Clear mock function calls
        jest.clearAllMocks();

        // Mock app paths
        app.getPath.mockImplementation(name => {
            switch (name) {
                case 'userData':
                    return '/mock/userData';
                default:
                    return '/mock/' + name;
            }
        });

        // Mock logger instance
        loggerInstance = new Logger();
        Logger.mockImplementation(() => loggerInstance);

        // Mock DB instance
        dbInstance = new DB();
        dbInstance.migrate = jest.fn().mockResolvedValue();
        DB.mockImplementation(() => dbInstance);

        // Mock SecureStore
        SecureStore.readKeys.mockResolvedValue({
            primary: 'testKey1',
            secondary: 'testKey2'
        });

        // Reset the module registry for main.js
        jest.resetModules();
    });

    describe('Initialization', () => {
        test('initializes required services on app ready', async () => {
            require('../main');
            
            const readyCallback = app.on.mock.calls.find(call => call[0] === 'ready')[1];
            await readyCallback();

            expect(DB).toHaveBeenCalledWith('/mock/userData/tradewiz.sqlite');
            expect(dbInstance.migrate).toHaveBeenCalled();
            expect(Logger).toHaveBeenCalledWith('/mock/userData');
            expect(SecureStore.readKeys).toHaveBeenCalledWith('/mock/userData');
            expect(AnalysisEngine).toHaveBeenCalledWith(expect.objectContaining({
                db: dbInstance,
                appDataPath: '/mock/userData',
                logger: loggerInstance,
                apiKeys: expect.any(Object)
            }));
        });

        test('handles missing API keys', async () => {
            SecureStore.readKeys.mockResolvedValue(null);
            delete process.env.UN_COMTRADE_PRIMARY;
            
            require('../main');
            
            const readyCallback = app.on.mock.calls.find(call => call[0] === 'ready')[1];
            await readyCallback();

            // Main window should still be created
            expect(BrowserWindow).toHaveBeenCalled();

            // Should send init error to renderer
            const mainWindow = BrowserWindow.mock.instances[0];
            const loadCallback = mainWindow.webContents.on.mock.calls.find(call => call[0] === 'did-finish-load')[1];
            loadCallback();

            expect(mainWindow.webContents.send).toHaveBeenCalledWith(
                'app:init-error',
                'UN COMTRADE API keys not found. Please configure your API keys.'
            );
        });

        test('notifies renderer of successful initialization', async () => {
            require('../main');
            
            const readyCallback = app.on.mock.calls.find(call => call[0] === 'ready')[1];
            await readyCallback();

            const mainWindow = BrowserWindow.mock.instances[0];
            const loadCallback = mainWindow.webContents.on.mock.calls.find(call => call[0] === 'did-finish-load')[1];
            loadCallback();

            expect(mainWindow.webContents.send).toHaveBeenCalledWith('app:initialized');
        });
    });

    describe('IPC Handlers', () => {
        beforeEach(async () => {
            require('../main');
            const readyCallback = app.on.mock.calls.find(call => call[0] === 'ready')[1];
            await readyCallback();
        });

        test('registers all required IPC handlers', () => {
            expect(ipcMain.handle).toHaveBeenCalledWith('invoice:analyze', expect.any(Function));
            expect(ipcMain.handle).toHaveBeenCalledWith('priceStats:refresh', expect.any(Function));
            expect(ipcMain.handle).toHaveBeenCalledWith('keys:save', expect.any(Function));
            expect(ipcMain.handle).toHaveBeenCalledWith('keys:read', expect.any(Function));
            expect(ipcMain.handle).toHaveBeenCalledWith('invoice:generateAuditPacket', expect.any(Function));
        });

        test('wraps handler responses in standard format', async () => {
            const mockResult = { data: 'test' };
            handlers.invokeAnalyze.mockResolvedValue(mockResult);

            const analyzeHandler = ipcMain.handle.mock.calls.find(call => call[0] === 'invoice:analyze')[1];
            const response = await analyzeHandler({}, { test: 'data' });

            expect(response).toEqual({
                ok: true,
                result: mockResult
            });
        });

        test('wraps handler errors in standard format', async () => {
            const mockError = new Error('Test error');
            handlers.invokeAnalyze.mockRejectedValue(mockError);

            const analyzeHandler = ipcMain.handle.mock.calls.find(call => call[0] === 'invoice:analyze')[1];
            const response = await analyzeHandler({}, { test: 'data' });

            expect(response).toEqual({
                ok: false,
                error: 'Test error'
            });
        });

        test('updates engine when API keys change', async () => {
            const saveKeysHandler = ipcMain.handle.mock.calls.find(call => call[0] === 'keys:save')[1];
            const newKeys = {
                primary: 'newKey1',
                secondary: 'newKey2',
                masterPassphrase: 'test123'
            };

            handlers.saveKeys.mockResolvedValue(true);
            await saveKeysHandler({}, newKeys);

            // Engine should be initialized during app ready
            const engine = AnalysisEngine.mock.instances[0];
            expect(engine.comtradeClient.primaryKey).toBe('newKey1');
            expect(engine.comtradeClient.secondaryKey).toBe('newKey2');
        });
    });

    describe('App Lifecycle', () => {
        test('creates main window with correct settings', () => {
            require('../main');
            
            const readyCallback = app.on.mock.calls.find(call => call[0] === 'ready')[1];
            readyCallback();
            
            expect(BrowserWindow).toHaveBeenCalledWith(expect.objectContaining({
                width: 1200,
                height: 800,
                webPreferences: expect.objectContaining({
                    nodeIntegration: false,
                    contextIsolation: true,
                    preload: expect.stringContaining('preload.js')
                })
            }));
        });

        test('quits on all windows closed (Windows/Linux)', () => {
            process.platform = 'win32';
            require('../main');
            
            const closeCallback = app.on.mock.calls.find(call => call[0] === 'window-all-closed')[1];
            closeCallback();
            
            expect(app.quit).toHaveBeenCalled();
        });

        test('does not quit on all windows closed (macOS)', () => {
            process.platform = 'darwin';
            require('../main');
            
            const closeCallback = app.on.mock.calls.find(call => call[0] === 'window-all-closed')[1];
            closeCallback();
            
            expect(app.quit).not.toHaveBeenCalled();
        });
    });
});