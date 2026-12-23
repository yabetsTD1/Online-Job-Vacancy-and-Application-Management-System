using System.Text.Json;
using JobConnect.API.Data;
using JobConnect.API.DTOs;
using JobConnect.API.Helpers;
using JobConnect.API.Models;
using Microsoft.EntityFrameworkCore;

namespace JobConnect.API.Middleware;

public class ActiveUserMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context, JobConnectDbContext db)
    {
        if (context.User.Identity?.IsAuthenticated == true)
        {
            var userId = context.User.TryGetUserId();
            var isActive = userId.HasValue && await db.Users
                .AsNoTracking()
                .AnyAsync(u => u.UserID == userId.Value && u.AccountStatus == AccountStatuses.Active);

            if (!isActive)
            {
                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                context.Response.ContentType = "application/json";
                var payload = new ApiErrorResponse(
                    "Your account has been disabled or is no longer accessible. Please contact an administrator.",
                    StatusCode: StatusCodes.Status403Forbidden);
                await context.Response.WriteAsync(JsonSerializer.Serialize(payload, new JsonSerializerOptions
                {
                    PropertyNamingPolicy = JsonNamingPolicy.CamelCase
                }));
                return;
            }
        }

        await next(context);
    }
}
