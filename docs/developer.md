# TradeWiz Developer Documentation

## Architecture Overview

### System Components

1. Main Process (Electron)
   - Application lifecycle
   - IPC communication
   - System integration

2. Renderer Process (React/Vite)
   - User interface
   - State management
   - Component hierarchy

3. Analysis Engine
   - Data processing
   - Statistical analysis
   - Report generation

### Data Flow

```mermaid
graph TD
    A[UI Input] --> B[IPC Bridge]
    B --> C[Analysis Engine]
    C --> D[UN COMTRADE API]
    D --> C
    C --> E[Local Database]
    C --> B
    B --> F[UI Output]
```

## API Documentation

### UN COMTRADE Integration

1. Client Implementation
   - Rate limiting
   - Error handling
   - Response caching

2. API Endpoints
   - Data retrieval
   - Statistical analysis
   - Reference data

3. Authentication
   - Key management
   - Request signing
   - Security measures

### Internal APIs

1. IPC Channels
   - Analysis requests
   - Progress updates
   - Error handling

2. Database Operations
   - CRUD operations
   - Migration handling
   - Backup management

## Build Instructions

### Prerequisites

- Node.js 18+ (LTS)
- npm
- Windows build environment
- UN COMTRADE API keys

### Development Setup

1. Clone Repository

```bash
git clone [repository-url]
cd tradewiz
```

1. Install Dependencies

```bash
npm install
```

1. Configure Environment

```bash
# Create .env file with:
UN_COMTRADE_PRIMARY_KEY=your-primary-key
UN_COMTRADE_SECONDARY_KEY=your-secondary-key
```

1. Start Development Server

```bash
npm run dev
```

### Production Build

1. Prepare Build

```bash
npm run build
```

1. Test Installer

```bash
npm run test-installer
```

1. Create Release

```bash
npm run release
```

## Contributing Guidelines

### Code Standards

1. Style Guide
   - ESLint configuration
   - Prettier settings
   - TypeScript rules

2. Testing Requirements
   - Unit tests required
   - Integration tests
   - E2E coverage

### Development Workflow

1. Branch Strategy
   - feature/[name]
   - bugfix/[name]
   - release/[version]

2. Commit Guidelines
   - Conventional commits
   - Detailed messages
   - Issue references

### Testing

1. Test Types
   - Unit tests (Jest)
   - Integration tests
   - E2E tests

2. Coverage Requirements
   - 80% minimum coverage
   - Critical path testing
   - Edge case handling

## Security Guidelines

### Data Protection

1. API Key Storage
   - System keychain
   - Environment variables
   - Configuration files

2. Sensitive Data
   - Encryption methods
   - Secure storage
   - Data cleanup

### Code Security

1. Dependencies
   - Regular updates
   - Security scanning
   - Version locking

2. Input Validation
   - Sanitization
   - Type checking
   - Error boundaries

## Deployment

### Release Process

1. Version Control
   - Semantic versioning
   - Changelog updates
   - Release notes

2. Distribution
   - Installer creation
   - Auto-updates
   - Release channels

### Maintenance

1. Monitoring
   - Error tracking
   - Usage metrics
   - Performance data

2. Updates
   - Security patches
   - Feature releases
   - Hotfix process
