-- Table and indexes
BEGIN TRANSACTION;

CREATE TABLE dbo.analysis_events (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    operation_id NVARCHAR(255) NOT NULL,
    type NVARCHAR(100) NOT NULL,
    status NVARCHAR(50) NOT NULL,
    data NVARCHAR(MAX) NOT NULL,
    timestamp DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE()
);

CREATE INDEX idx_analysis_events_operation_id ON dbo.analysis_events(operation_id);
CREATE INDEX idx_analysis_events_status ON dbo.analysis_events(status);
CREATE INDEX idx_analysis_events_timestamp ON dbo.analysis_events(timestamp DESC);

COMMIT TRANSACTION;
GO

-- Cleanup procedure
CREATE PROCEDURE dbo.cleanup_old_analysis_events
AS
BEGIN
    DELETE FROM dbo.analysis_events
    WHERE timestamp < DATEADD(day, -30, GETUTCDATE());
END;
GO

-- SQL Agent job
IF EXISTS (SELECT * FROM msdb.dbo.sysjobs WHERE name = N'CleanupAnalysisEvents')
BEGIN
    EXEC msdb.dbo.sp_delete_job @job_name = N'CleanupAnalysisEvents';
END;
GO

BEGIN TRANSACTION;

DECLARE @JobID UNIQUEIDENTIFIER;
EXEC msdb.dbo.sp_add_job @job_name = N'CleanupAnalysisEvents',
    @enabled = 1,
    @notify_level_eventlog = 0,
    @notify_level_email = 2,
    @notify_level_page = 2,
    @delete_level = 0,
    @job_id = @JobID OUTPUT;

EXEC msdb.dbo.sp_add_jobstep @job_id = @JobID,
    @step_name = N'Cleanup Old Events',
    @subsystem = N'TSQL',
    @command = N'EXEC dbo.cleanup_old_analysis_events',
    @retry_attempts = 3,
    @retry_interval = 5;

EXEC msdb.dbo.sp_add_jobschedule @job_id = @JobID,
    @name = N'DailyCleanup',
    @freq_type = 4,
    @freq_interval = 1,
    @active_start_time = 000000;

EXEC msdb.dbo.sp_add_jobserver @job_id = @JobID;

COMMIT TRANSACTION;