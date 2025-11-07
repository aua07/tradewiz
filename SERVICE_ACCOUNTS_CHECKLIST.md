# TradeWiz Service Accounts Setup Guide

This guide provides the step-by-step sequence for setting up all required services for TradeWiz PWA, organized in the order a professional developer would follow.

## Setup Sequence Overview

1. Configure development environment
2. Set up essential services (UN COMTRADE, Supabase, Vercel)
3. Configure optional services
4. Deploy application

## Essential Services Setup (Required)

### 1. UN COMTRADE API Setup
1. **Account Creation**:
   - Visit https://comtradedeveloper.un.org/
   - Click "Register" and create account with business email
   - Verify email address
   - Login to UN COMTRADE account

2. **API Key Generation**:
   - Navigate to API Access section
   - Request Primary API key (automatic)
   - Request Secondary API key (submit reason for failover need)
   - Save both keys securely

3. **TradeWiz Integration**:
   ```bash
   # Create .env.local file in root directory
   UN_COMTRADE_PRIMARY=your_primary_key
   UN_COMTRADE_SECONDARY=your_secondary_key
   ```

4. **Verify Integration**:
   - Run test suite for UN COMTRADE integration:
     ```bash
     npm run test:comtrade
     ```
   - Check rate limits in dashboard

5. **Production Configuration**:
   - Add keys to Vercel environment variables
   - Set up key rotation schedule (recommended: every 6 months)
   - Configure usage alerts

### 2. Supabase Setup
1. **Account Creation**:
   - Visit https://supabase.com
   - Click "Start your project"
   - Sign up with GitHub account (recommended)

2. **Project Setup**:
   - Create new organization (if needed)
   - Click "New Project"
   - Name: "tradewiz-[environment]" (e.g., tradewiz-dev)
   - Choose region closest to users
   - Set up database password
   - Select pricing plan (Production for live deployment)

3. **Database Configuration**:
   ```sql
   -- Run migrations from /migrations folder
   cd migrations
   psql -h YOUR_SUPABASE_HOST -d postgres -U postgres -f init.sql
   ```

4. **Authentication Setup**:
   - Enable Email/Password authentication
   - Configure OAuth providers if needed
   - Set up email templates
   - Configure password policies

5. **TradeWiz Integration**:
   ```bash
   # Add to .env.local
   NEXT_PUBLIC_SUPABASE_URL=your_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_key
   ```

6. **Security Configuration**:
   - Set up Row Level Security (RLS)
   - Configure API rate limits
   - Set up backup schedule
   - Enable audit logs

7. **Verify Setup**:
   ```bash
   npm run test:db
   npm run test:auth
   ```

### 3. Vercel Deployment Setup
1. **Account Creation**:
   - Visit https://vercel.com
   - Click "Sign Up"
   - Connect with GitHub account
   - Create Team (optional for collaboration)

2. **Project Setup**:
   - Click "Import Project"
   - Select TradeWiz repository
   - Configure project settings:
     ```json
     {
       "framework": "nextjs",
       "buildCommand": "npm run build",
       "installCommand": "npm install"
     }
     ```

3. **Environment Configuration**:
   - Add all environment variables:
     ```bash
     # Required
     UN_COMTRADE_PRIMARY
     UN_COMTRADE_SECONDARY
     NEXT_PUBLIC_SUPABASE_URL
     NEXT_PUBLIC_SUPABASE_ANON_KEY
     SUPABASE_SERVICE_ROLE_KEY
     
     # Optional
     EXCHANGE_RATE_API_KEY
     SENTRY_DSN
     ```

4. **Domain Setup**:
   - Add custom domain
   - Configure SSL
   - Set up redirects if needed

5. **Deployment Configuration**:
   - Enable automatic deployments
   - Configure preview deployments
   - Set up deployment protection rules
   - Configure build cache

6. **Monitoring Setup**:
   - Enable Vercel Analytics
   - Configure performance monitoring
   - Set up error tracking
   - Enable real-time logs

7. **Verify Deployment**:
   ```bash
   # Test production build locally
   npm run build
   npm run start
   
   # Deploy to production
   git push origin main
   ```

## Optional Services Setup (Recommended)

### 1. Exchange Rate API Setup
1. **Provider Selection**:
   - ExchangeRates API (recommended): https://exchangeratesapi.io/
   - Alternative: https://openexchangerates.org/

2. **Account Setup**:
   - Register for account
   - Choose appropriate plan based on:
     - Number of requests needed
     - Currency pairs required
     - Update frequency needed
   - Generate API key

3. **TradeWiz Integration**:
   ```bash
   # Add to .env.local
   EXCHANGE_RATE_API_KEY=your_api_key
   EXCHANGE_RATE_API_ENDPOINT=https://api.exchangeratesapi.io/v1/
   ```

4. **Verify Integration**:
   ```bash
   # Test currency conversion
   npm run test:currency
   ```

5. **Production Setup**:
   - Add API key to Vercel environment
   - Configure rate limiting
   - Set up monitoring for API usage

### 2. GitHub Setup
1. **Account Setup**:
   - Create account at https://github.com
   - Enable 2FA (required for deployment)
   - Configure SSH keys for development

2. **Repository Configuration**:
   ```bash
   # Initialize and push repository
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin your_repo_url
   git push -u origin main
   ```

3. **Access Token Generation**:
   - Go to Settings > Developer settings > Personal access tokens
   - Generate new token with scopes:
     - repo
     - workflow
     - read:packages
   - Save token securely

4. **GitHub Actions Setup**:
   ```yaml
   # Create .github/workflows/ci.yml
   name: CI
   on: [push, pull_request]
   jobs:
     test:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v2
         - uses: actions/setup-node@v2
         - run: npm ci
         - run: npm test
   ```

5. **Branch Protection**:
   - Enable branch protection rules
   - Require pull request reviews
   - Enable status checks
   - Enforce signed commits

### 3. Monitoring Services Setup
1. **Sentry Error Tracking**:
   - Visit https://sentry.io
   - Create account and organization
   - Create project for TradeWiz
   - Get DSN key
   - Integration:
     ```bash
     # Add to .env.local
     NEXT_PUBLIC_SENTRY_DSN=your_dsn_key
     
     # Install SDK
     npm install @sentry/nextjs
     
     # Initialize in _app.tsx
     import * as Sentry from '@sentry/nextjs';
     Sentry.init({...})
     ```

2. **Grafana Cloud Setup** (Optional):
   - Register at https://grafana.com/products/cloud/
   - Create new stack
   - Configure metrics endpoints
   - Integration:
     ```bash
     # Add to .env.local
     GRAFANA_API_KEY=your_api_key
     GRAFANA_HOST=your_grafana_host
     
     # Install client
     npm install @grafana/grafana-api
     ```

3. **Application Performance Monitoring**:
   - Enable Vercel Analytics (included)
   - Configure custom metrics
   - Set up alerts
   - Integration:
     ```bash
     # Add to next.config.js
     module.exports = {
       experimental: {
         webVitals: true
       }
     }
     ```

## GitHub Repository Setup

### 1. Initial Repository Configuration
1. **GitHub Account Setup**:
   - Create account at https://github.com
   - Enable 2FA for security
   - Generate SSH key:
     ```bash
     ssh-keygen -t ed25519 -C "your_email@example.com"
     # Add SSH key to GitHub account
     ```

2. **Repository Creation**:
   ```bash
   # Create new repository on GitHub
   # Name: tradewiz
   # Type: Public or Private
   # Initialize with: README.md, .gitignore (Node)
   ```

3. **Local Repository Setup**:
   ```bash
   # Initialize Git repository
   git init

   # Add .gitignore for sensitive files
   cat > .gitignore << EOL
   # Dependencies
   node_modules/
   .pnp
   .pnp.js

   # Testing
   coverage/

   # Production
   build/
   .next/
   out/

   # Environment
   .env
   .env.local
   .env.development.local
   .env.test.local
   .env.production.local

   # Debug
   npm-debug.log*
   yarn-debug.log*
   yarn-error.log*

   # IDE
   .idea/
   .vscode/
   *.swp
   *.swo

   # OS
   .DS_Store
   Thumbs.db
   EOL

   # Configure Git
   git config user.name "Your Name"
   git config user.email "your_email@example.com"

   # Add remote repository
   git remote add origin git@github.com:username/tradewiz.git
   ```

4. **Initial Commit**:
   ```bash
   # Stage all files
   git add .

   # Initial commit
   git commit -m "Initial commit: TradeWiz PWA setup"

   # Push to main branch
   git branch -M main
   git push -u origin main
   ```

5. **Branch Protection Setup**:
   - Go to repository Settings > Branches
   - Add branch protection rule for `main`:
     - Require pull request reviews
     - Require status checks to pass
     - Include administrators
     - Allow force pushes: Disabled

6. **GitHub Actions Setup**:
   ```bash
   # Create workflows directory
   mkdir -p .github/workflows

   # Create CI workflow
   cat > .github/workflows/ci.yml << EOL
   name: CI
   on:
     push:
       branches: [ main ]
     pull_request:
       branches: [ main ]
   
   jobs:
     test:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v3
         - uses: actions/setup-node@v3
           with:
             node-version: '18'
             cache: 'npm'
         - run: npm ci
         - run: npm run lint
         - run: npm run type-check
         - run: npm test
   EOL
   ```

7. **Service Integration**:
   - Connect repository to Vercel:
     - Go to Vercel dashboard
     - Import project
     - Select tradewiz repository
     - Configure build settings
   - Set up Supabase integration:
     - Enable GitHub integration in Supabase
     - Configure database migrations
   - Configure Sentry:
     - Link GitHub repository
     - Set up release tracking

8. **Development Workflow**:
   ```bash
   # Create feature branch
   git checkout -b feature/new-feature

   # Make changes and commit
   git add .
   git commit -m "feat: add new feature"

   # Push changes
   git push origin feature/new-feature

   # Create pull request on GitHub
   # Merge after review and CI passes
   ```

9. **Security Best Practices**:
   - Enable Dependabot alerts
   - Configure CodeQL analysis
   - Set up secret scanning
   - Enable automated security updates

10. **Documentation**:
    - Update README.md with:
      - Project description
      - Setup instructions
      - Development workflow
      - Contribution guidelines
    - Add CONTRIBUTING.md
    - Add LICENSE file

## Development Tools (Optional)

### 1. VS Code Configuration
1. **Installation & Setup**:
   - Download VS Code from https://code.visualstudio.com
   - Install recommended extensions:
     ```bash
     code --install-extension github.copilot
     code --install-extension supabase.supabase-vscode
     code --install-extension rangav.vscode-thunder-client
     ```

2. **GitHub Copilot Setup**:
   - Sign in to GitHub account in VS Code
   - Enable GitHub Copilot
   - Configure settings:
     ```json
     {
       "github.copilot.enable": {
         "*": true,
         "plaintext": false,
         "markdown": false
       }
     }
     ```

3. **Project Configuration**:
   - Install workspace recommended extensions
   - Configure debugging
   - Set up task runners
   - Configure linting and formatting

## Final Integration Steps

1. **Environment Setup**:
   ```bash
   # Create production environment file
   cp .env.local .env.production
   
   # Verify all required variables
   npm run check:env
   ```

2. **Integration Testing**:
   ```bash
   # Run all integration tests
   npm run test:integration
   
   # Test specific services
   npm run test:comtrade
   npm run test:supabase
   npm run test:currency
   ```

3. **Production Deployment**:
   ```bash
   # Build and deploy
   npm run build
   npm run deploy
   
   # Verify deployment
   npm run verify:deployment
   ```

4. **Post-Deployment Verification**:
   - [ ] Test authentication flow
   - [ ] Verify API integrations
   - [ ] Check monitoring setup
   - [ ] Validate error tracking
   - [ ] Test data persistence
   - [ ] Verify SSL/TLS
   - [ ] Check performance metrics

## Security Checklist

1. **API Security**:
   - [ ] All keys stored in environment variables
   - [ ] Keys not committed to version control
   - [ ] Rate limiting configured
   - [ ] API monitoring enabled

2. **Access Control**:
   - [ ] Team members have appropriate access levels
   - [ ] 2FA enabled for all accounts
   - [ ] SSH keys configured for development
   - [ ] Branch protection rules enabled

3. **Monitoring**:
   - [ ] Error tracking configured
   - [ ] Performance monitoring enabled
   - [ ] Usage alerts set up
   - [ ] Audit logging enabled

4. **Maintenance**:
   - [ ] API key rotation schedule
   - [ ] Backup schedule
   - [ ] Update monitoring
   - [ ] Security patch process