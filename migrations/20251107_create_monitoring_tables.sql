-- Table for tracking cache statistics
BEGIN TRANSACTION;

CREATE TABLE dbo.cache_stats (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    hits INT NOT NULL DEFAULT 0,
    misses INT NOT NULL DEFAULT 0,
    timestamp DATETIME2 NOT NULL DEFAULT GETUTCDATE()
);

CREATE INDEX idx_cache_stats_timestamp ON dbo.cache_stats(timestamp DESC);

-- Table for tracking API usage
CREATE TABLE dbo.api_usage (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    requests_count INT NOT NULL DEFAULT 0,
    reset_at DATETIME2 NOT NULL,
    timestamp DATETIME2 NOT NULL DEFAULT GETUTCDATE()
);

CREATE INDEX idx_api_usage_timestamp ON dbo.api_usage(timestamp DESC);

COMMIT TRANSACTION;