# TradeWiz Security Documentation

## Key Management

### UN COMTRADE API Keys

1. Storage
   - Keys stored in system keychain
   - Never stored in plain text
   - Access requires master passphrase

2. Rotation Policy
   - Rotate keys every 90 days
   - Schedule rotations during low-usage periods
   - Test new keys before deactivating old ones

3. Emergency Procedures
   - Immediate key rotation if compromised
   - Report to UN COMTRADE support
   - Audit trail investigation

### Master Passphrase

1. Requirements
   - Minimum 12 characters
   - Complex character mix
   - No dictionary words
   - Unique to TradeWiz

2. Storage
   - Argon2id hash only
   - No recovery possible
   - Change requires current passphrase

## Data Protection

### At Rest

1. Database Encryption
   - AES-256 encryption
   - Unique key per installation
   - Protected by master passphrase

2. Config Files
   - Sensitive data in keychain
   - Non-sensitive in config.json
   - Regular permission checks

### In Transit

1. API Communication
   - HTTPS required
   - Certificate validation
   - No insecure fallback

2. Local Communication
   - IPC encryption
   - Process isolation
   - Memory protection

## Audit Trail

### Logging

1. Security Events
   - Authentication attempts
   - Key rotations
   - Configuration changes

2. API Usage
   - Request timestamps
   - Response status
   - Rate limit tracking

3. Log Protection
   - Encrypted at rest
   - Rotation enforced
   - Access controlled

### Monitoring

1. Failed Attempts
   - Three strikes lockout
   - Geographic anomaly detection
   - Unusual pattern alerts

2. Resource Usage
   - API quota monitoring
   - Database size tracking
   - Memory usage alerts

## Best Practices

### Installation

1. Clean Environment
   - Dedicated user account
   - Minimal permissions
   - Regular updates

2. Network Security
   - Firewall rules
   - Proxy configuration
   - DNS security

### Operation

1. Access Control
   - Single user per installation
   - No shared accounts
   - Regular access review

2. Maintenance
   - Weekly updates
   - Monthly security review
   - Quarterly key rotation

## Incident Response

### Detection

1. Indicators
   - Failed authentication spikes
   - Unusual API patterns
   - Resource anomalies

2. Alerts
   - Real-time notifications
   - Log correlation
   - Trend analysis

### Response

1. Immediate Actions
   - Suspend API access
   - Rotate compromised keys
   - Isolate affected systems

2. Recovery
   - Security review
   - Update credentials
   - Restore from backup

## Compliance

### Data Handling

1. UN COMTRADE Terms
   - Usage restrictions
   - Attribution requirements
   - Data retention limits

2. Local Requirements
   - Privacy laws
   - Data protection
   - Export controls

### Documentation

1. Security Log
   - Incident reports
   - Change management
   - Access records

2. Compliance Reports
   - Monthly summaries
   - Quarterly reviews
   - Annual assessments
