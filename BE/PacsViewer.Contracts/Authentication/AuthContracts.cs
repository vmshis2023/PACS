namespace PacsViewer.Contracts.Authentication;

public sealed record LoginRequest(string Username, string Password);

public sealed record AuthenticationResponse(
    string UserId,
    string FullName,
    bool IsAdmin,
    string BranchId,
    string AccessToken,
    DateTime AccessTokenExpiresAt,
    IReadOnlyList<string> Permissions);
