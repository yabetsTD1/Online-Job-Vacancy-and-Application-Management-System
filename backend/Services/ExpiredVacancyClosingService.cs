using JobConnect.API.Data;
using JobConnect.API.Models;
using Microsoft.EntityFrameworkCore;

namespace JobConnect.API.Services;

/// <summary>
/// Scheduled background job that automatically closes expired Published vacancies
/// per the 3NF SQL implementation note #5.
/// </summary>
public class ExpiredVacancyClosingService(
    IServiceScopeFactory scopeFactory,
    ILogger<ExpiredVacancyClosingService> logger) : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromHours(1);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await CloseExpiredVacanciesAsync(stoppingToken);
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Skipped expired-vacancy closing pass (database may be offline).");
            }

            try
            {
                await Task.Delay(Interval, stoppingToken);
            }
            catch (OperationCanceledException)
            {
                break;
            }
        }
    }

    public async Task<int> CloseExpiredVacanciesAsync(CancellationToken ct = default)
    {
        using var scope = scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<JobConnectDbContext>();

        var publishedId = await db.VacancyStatuses
            .Where(s => s.StatusName == VacancyStatusNames.Published)
            .Select(s => (int?)s.VacancyStatusID)
            .FirstOrDefaultAsync(ct);

        var closedId = await db.VacancyStatuses
            .Where(s => s.StatusName == VacancyStatusNames.Closed)
            .Select(s => (int?)s.VacancyStatusID)
            .FirstOrDefaultAsync(ct);

        if (publishedId is null || closedId is null) return 0;

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var expired = await db.JobVacancies
            .Where(v => v.VacancyStatusID == publishedId.Value && v.ApplicationDeadline < today)
            .ToListAsync(ct);

        if (expired.Count == 0) return 0;

        var now = DateTime.UtcNow;
        foreach (var vac in expired)
        {
            vac.VacancyStatusID = closedId.Value;
            vac.UpdatedAt = now;
            db.AuditLogs.Add(new AuditLog
            {
                UserID = null,
                ActionType = "VACANCY_AUTO_CLOSED",
                EntityName = "JobVacancy",
                EntityID = vac.VacancyID.ToString(),
                ActionDetails = $"Automatically closed expired vacancy '{vac.JobTitle}' (deadline {vac.ApplicationDeadline}).",
                CreatedAt = now
            });
        }

        await db.SaveChangesAsync(ct);
        logger.LogInformation("Automatically closed {Count} expired vacancies.", expired.Count);
        return expired.Count;
    }
}
