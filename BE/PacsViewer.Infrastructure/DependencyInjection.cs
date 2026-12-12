using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using PacsViewer.Application.Catalogs;
using PacsViewer.Application.Common.Interfaces;
using PacsViewer.Infrastructure.Authentication;
using PacsViewer.Infrastructure.Persistence;
using PacsViewer.Infrastructure.Storage;

namespace PacsViewer.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration config)
    {
        services.Configure<HisAccessSettings>(config.GetSection(HisAccessSettings.SectionName));
        services.Configure<JwtSettings>(config.GetSection(JwtSettings.SectionName));

        services.Configure<ImageStorageSettings>(config.GetSection(ImageStorageSettings.SectionName));
        // Bật/tắt VMS.FileApi: ImageStorage:Mode = "Direct" | "FileApi" (đổi xong phải chạy lại BE)
        var storage = config.GetSection(ImageStorageSettings.SectionName).Get<ImageStorageSettings>() ?? new();
        if (string.Equals(storage.Mode, "FileApi", StringComparison.OrdinalIgnoreCase))
        {
            services.AddHttpClient(FileApiImageFileProvider.ClientName, c =>
            {
                c.BaseAddress = new Uri(storage.FileApi.BaseUrl.TrimEnd('/') + "/");
                c.Timeout = TimeSpan.FromMinutes(10);
                if (!string.IsNullOrWhiteSpace(storage.FileApi.ApiKey)) c.DefaultRequestHeaders.Add("X-Api-Key", storage.FileApi.ApiKey);
            });
            services.AddSingleton<IImageFileProvider, FileApiImageFileProvider>();
        }
        else
        {
            services.AddSingleton<IImageFileProvider, DirectImageFileProvider>();
        }
        services.AddScoped<IViewerRepository, ViewerRepository>();
        services.AddSingleton<ISqlConnectionFactory, SqlConnectionFactory>();
        services.AddSingleton<IPasswordHasher, PasswordHasher>();
        services.AddSingleton<IJwtTokenGenerator, JwtTokenGenerator>();
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IStudyRepository, StudyRepository>();
        services.AddScoped<DeviceRepository>();
        services.AddScoped<IDeviceRepository>(sp => sp.GetRequiredService<DeviceRepository>());
        services.AddScoped<IModalityRepository>(sp => sp.GetRequiredService<DeviceRepository>());
        services.AddScoped<IPrintTemplateRepository, PrintTemplateRepository>();
        services.AddScoped<IGenericCatalogRepository, GenericCatalogRepository>();
        services.AddScoped<IUserAdminRepository, UserAdminRepository>();
        services.AddScoped<IPacsAccountRepository, PacsAccountRepository>();
        services.AddScoped<PacsViewer.Application.Settings.IViewerSettingsRepository, ViewerSettingsRepository>();
        services.AddScoped<IRegistrationRepository, RegistrationRepository>();
        services.AddScoped<ISurveyRegionRepository, SurveyRegionRepository>();
        return services;
    }
}
