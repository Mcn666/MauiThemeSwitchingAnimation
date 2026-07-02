using MauiThemeSwitchingAnimation.Services;
using Microsoft.Extensions.Logging;

namespace MauiThemeSwitchingAnimation
{
    public static class MauiProgram
    {
        public static MauiApp CreateMauiApp()
        {
            var builder = MauiApp.CreateBuilder();
            builder
                .UseMauiApp<App>()
                .ConfigureFonts(fonts =>
                {
                    fonts.AddFont("OpenSans-Regular.ttf", "OpenSansRegular");
                });

            builder.Services.AddMauiBlazorWebView();

#if ANDROID
            builder.Services.AddSingleton<ISafeAreaService, MauiThemeSwitchingAnimation.Services.SafeAreaService>();
#else
            builder.Services.AddSingleton<ISafeAreaService, MauiThemeSwitchingAnimation.Services.DefaultSafeAreaService>();
#endif

#if DEBUG
    		builder.Services.AddBlazorWebViewDeveloperTools();
    		builder.Logging.AddDebug();
#endif

            return builder.Build();
        }
    }
}
