using Microsoft.Extensions.DependencyInjection;
using PacsViewer.Application.Authentication;
using PacsViewer.Application.Catalogs;
using PacsViewer.Application.Studies;

namespace PacsViewer.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<LoginHandler>();
        services.AddScoped<GetStudyListHandler>();
        services.AddScoped<GetViewerStudyHandler>();
        services.AddScoped<GetImageFileHandler>();
        services.AddScoped<ListDevicesHandler>();
        services.AddScoped<GetDeviceHandler>();
        services.AddScoped<SaveDeviceHandler>();
        services.AddScoped<DeleteDeviceHandler>();
        services.AddScoped<ListModalitiesHandler>();
        services.AddScoped<GenericCatalogService>();
        services.AddScoped<AdminService>();
        services.AddScoped<RegistrationService>();
        services.AddScoped<PacsViewer.Application.Settings.ViewerSettingsService>();
        services.AddScoped<ListPrintTemplatesHandler>();
        services.AddScoped<SavePrintTemplateHandler>();
        services.AddScoped<DeletePrintTemplateHandler>();
        services.AddScoped<ListSurveyRegionsHandler>();
        services.AddScoped<SaveSurveyRegionHandler>();
        services.AddScoped<DeleteSurveyRegionHandler>();
        services.AddScoped<ListServiceGroupsHandler>();
        return services;
    }
}
