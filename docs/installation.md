# TradeWiz Installation Guide

## System Requirements

- Windows 10/11
- Node.js 18+ (LTS)
- 4GB RAM minimum
- 500MB free disk space
- Internet connection for UN COMTRADE API access

## Installation Steps

1. Download the latest TradeWiz installer (.exe) from the official release page
2. Run the installer and follow the wizard prompts
3. Launch TradeWiz after installation
4. On first run, you'll be prompted to:
   - Set up your UN COMTRADE API keys
   - Configure your master passphrase
   - Select data storage location

## UN COMTRADE API Setup

### Getting API Keys

1. Create a UN COMTRADE account:
   - Visit [UN COMTRADE Developer Portal](https://comtradedeveloper.un.org)
   - Register using your email address
   
2. Obtain API subscription keys:
   - Log in to the Developer Portal
   - Browse products at [UN COMTRADE Products](https://comtradedeveloper.un.org/products)
   - Select appropriate API tier:
     - Free API (basic account)
     - Premium Individual API (paid subscription)
     - Premium Institutional Pro API (institutional subscription)
   - Subscribe and note your Primary and Secondary keys
   - Keys will be available at [UN COMTRADE Profile](https://comtradedeveloper.un.org/profile)

### Configuring API Keys in TradeWiz

Option 1: Environment Variables (Development)

```powershell
setx UN_COMTRADE_PRIMARY_KEY "your-primary-key"
setx UN_COMTRADE_SECONDARY_KEY "your-secondary-key"
```

Option 2: Secure Store (Recommended)

1. Launch TradeWiz
2. Go to Settings > API Configuration
3. Enter your Primary and Secondary keys
4. Keys will be securely stored using system keychain

## Verification

After installation, verify:

1. TradeWiz launches successfully
2. Database is initialized at %APPDATA%/TradeWiz/tradewiz.sqlite
3. API connection test succeeds in Settings
4. Test data retrieval using the Sample Analysis feature

## Troubleshooting

### Common Issues

1. Database Initialization Failed
   - Ensure write permissions to %APPDATA%/TradeWiz
   - Check available disk space
   - Verify Node.js installation

2. API Connection Failed
   - Verify internet connectivity
   - Check API key configuration
   - Ensure subscription is active

3. Application Won't Start
   - Check Windows Event Viewer for errors
   - Verify Node.js version (18+)
   - Check installation logs

### Getting Help

- View logs at %APPDATA%/TradeWiz/logs
- Contact support with your log files
- Check documentation for common solutions
