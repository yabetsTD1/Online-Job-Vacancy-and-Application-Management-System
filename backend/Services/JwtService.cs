using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using JobConnect.API.Models;
using Microsoft.IdentityModel.Tokens;

namespace JobConnect.API.Services;

public interface IJwtService
{
    (string Token, DateTime ExpiresAt) GenerateToken(User user, string roleName);
}

public class JwtService(IConfiguration configuration) : IJwtService
{
    public (string Token, DateTime ExpiresAt) GenerateToken(User user, string roleName)
    {
        var key = configuration["Jwt:Key"];
        if (string.IsNullOrWhiteSpace(key) || key.Length < 32)
            throw new InvalidOperationException("Jwt:Key must be configured with at least 32 characters.");

        var issuer = configuration["Jwt:Issuer"] ?? "JobConnect.API";
        var audience = configuration["Jwt:Audience"] ?? "JobConnect.Client";
        var expiryHours = configuration.GetValue("Jwt:ExpiryHours", 8);
        var expiresAt = DateTime.UtcNow.AddHours(expiryHours);

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.UserID.ToString()),
            new(ClaimTypes.Email, user.Email),
            new(ClaimTypes.Name, user.FullName),
            new(ClaimTypes.Role, roleName),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        var credentials = new SigningCredentials(
            new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)),
            SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: expiresAt,
            signingCredentials: credentials);

        return (new JwtSecurityTokenHandler().WriteToken(token), expiresAt);
    }
}
