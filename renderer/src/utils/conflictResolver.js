export class ConflictResolver {
  static async resolveAnalysisConflict(localChanges, serverChanges) {
    // If the changes are from different time periods, both can be kept
    if (!this.timePeriodsOverlap(localChanges, serverChanges)) {
      return [...localChanges, ...serverChanges];
    }

    // If dealing with the same time period, use the most recent analysis
    return localChanges.map(local => {
      const server = serverChanges.find(s => s.id === local.id);
      if (!server) return local;

      return this.resolveTimestampConflict(local, server);
    });
  }

  static async resolvePreferencesConflict(local, server) {
    // For preferences, take the most recent changes per field
    const resolved = { ...server };
    
    Object.keys(local).forEach(key => {
      if (local[key].timestamp > (server[key]?.timestamp || 0)) {
        resolved[key] = local[key];
      }
    });

    return resolved;
  }

  static resolveTimestampConflict(local, server) {
    return local.timestamp > server.timestamp ? local : server;
  }

  static timePeriodsOverlap(changes1, changes2) {
    const range1 = this.getTimeRange(changes1);
    const range2 = this.getTimeRange(changes2);

    return range1.start <= range2.end && range2.start <= range1.end;
  }

  static getTimeRange(changes) {
    const timestamps = changes.map(c => c.timestamp);
    return {
      start: Math.min(...timestamps),
      end: Math.max(...timestamps)
    };
  }
}