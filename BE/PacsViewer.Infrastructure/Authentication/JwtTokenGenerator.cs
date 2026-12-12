using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using PacsViewer.Application.Common.Interfaces;
using PacsViewer.Domain.Entities;

namespace PacsViewer.Infrastructure.Authentication;

public sealed class JwtTokenGenerator(IOptions<JwtSettings> options) : IJwtTokenGenerator
{
    private readonly JwtSettings _s = options.Value;

    public AccessToken Generate(User user)
    {
        var expires = DateTime.UtcNow.AddMinutes(_s.ExpiryMinutes);
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.UserId),
            new(JwtRegisteredClaimNames.UniqueName, user.UserId),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new("BranchId", user.BranchId),
            new("FullName", user.FullName),
            new("IsAdmin", user.IsAdmin ? "true" : "false"),
        };
        claims.AddRange(user.Permissions.Select(p => new Claim("perm", p)));
        var credentials = new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_s.Secret)), SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(_s.Issuer, _s.Audience, claims, expires: expires, signingCredentials: credentials);
        return new AccessToken(new JwtSecurityTokenHandler().WriteToken(token), expires);
    }
}
