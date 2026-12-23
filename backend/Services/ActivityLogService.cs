using JobConnect.API.Data;
using JobConnect.API.Models;

namespace JobConnect.API.Services;

public interface IAuditLogService
{
    Task LogAsync(
        int? userId,
        string actionType,
        string? entityName,
        string? entityId,
        string? actionDetails,
        string? ipAddress = null,
        CancellationToken ct = default);
}

public class AuditLogService(JobConnectDbContext db) : IAuditLogService
{
    public async Task LogAsync(
        int? userId,
        string actionType,
        string? entityName,
        string? entityId,
        string? actionDetails,
        string? ipAddress = null,
        CancellationToken ct = default)
    {
        db.AuditLogs.Add(new AuditLog
        {
            UserID = userId,
            ActionType = actionType.Length > 100 ? actionType[..100] : actionType,
            EntityName = entityName?.Length > 100 ? entityName[..100] : entityName,
            EntityID = entityId?.Length > 100 ? entityId[..100] : entityId,
            ActionDetails = actionDetails?.Length > 1000 ? actionDetails[..1000] : actionDetails,
            IPAddress = ipAddress?.Length > 45 ? ipAddress[..45] : ipAddress,
            CreatedAt = DateTime.UtcNow
        });

        await db.SaveChangesAsync(ct);
    }
}
