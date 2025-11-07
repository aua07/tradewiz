# TradeWiz Configuration Guide

## Initial Setup

### Master Passphrase

1. On first launch, you'll be prompted to create a master passphrase
2. Requirements:
   - Minimum 12 characters
   - Mix of uppercase and lowercase letters
   - At least one number
   - At least one special character
3. Store this passphrase securely - it cannot be recovered if lost

### API Configuration

1. UN COMTRADE API Setup
   - Access Level: Free/Premium/Institutional
   - Request limits vary by subscription tier
   - Rate limiting enforced by API

2. API Key Management
   - Primary and Secondary keys required
   - Keys stored in system keychain
   - Regular rotation recommended (90 days)

## Data Storage

### Database Location

- Default: %APPDATA%/TradeWiz/tradewiz.sqlite
- Custom location can be configured in Settings
- Ensure adequate disk space (minimum 500MB)

### Backup Configuration

1. Automatic Backups
   - Enabled by default
   - Daily incremental backups
   - 7-day retention period

2. Manual Backups
   - Available in Settings > Backup
   - Choose custom location
   - Encryption optional

## Performance Settings

### Cache Configuration

1. Price Statistics Cache
   - TTL: 24 hours by default
   - Adjustable in Settings
   - Clear cache manually if needed

2. API Response Cache
   - Reduces API calls
   - Helps stay within rate limits
   - Cleared on version updates

## Security Settings

### Key Rotation

1. UN COMTRADE API Keys
   - Rotate every 90 days
   - Keep previous key during rotation
   - Test new key before deactivating old

2. Master Passphrase
   - Change in Settings > Security
   - Requires current passphrase
   - Updates encryption for stored data

### Audit Trail

1. Operation Logging
   - API calls logged
   - Analysis operations tracked
   - Error conditions recorded

2. Log Management
   - Location: %APPDATA%/TradeWiz/logs
   - Rotation: 30 days
   - Maximum size: 100MB

## Network Configuration

### Proxy Settings

1. System Proxy
   - Used by default
   - Configure in Windows settings

2. Custom Proxy
   - Available in Settings > Network
   - Support for authentication
   - HTTPS required

### API Endpoints

1. UN COMTRADE API
   - Base URL: [UN COMTRADE API](https://comtradedeveloper.un.org)
   - Timeout: 30 seconds
   - Retry attempts: 3

## Troubleshooting

### Common Configuration Issues

1. API Connection
   - Check network connectivity
   - Verify proxy settings
   - Confirm key validity

2. Database Access
   - Check permissions
   - Verify disk space
   - Test write access

### Advanced Settings

Located in %APPDATA%/TradeWiz/config.json:

```json
{
  "api": {
    "timeout": 30000,
    "retries": 3,
    "rateLimit": true
  },
  "cache": {
    "ttl": 86400,
    "maxSize": "100mb"
  },
  "security": {
    "keyRotation": 7776000,
    "maxAttempts": 3
  }
}
```
```