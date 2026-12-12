using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PacsViewer.Application.Authentication;
using PacsViewer.Contracts.Authentication;
using PacsViewer.Contracts.Common;

namespace PacsViewer.Api.Controllers;

[ApiController]
[Route("api/auth")]
[AllowAnonymous]
public sealed class AuthController(LoginHandler login) : ControllerBase
{
    [HttpPost("login")]
    public async Task<ApiResponse<AuthenticationResponse>> Login(LoginRequest request, CancellationToken ct) =>
        new(await login.HandleAsync(request, ct));
}
