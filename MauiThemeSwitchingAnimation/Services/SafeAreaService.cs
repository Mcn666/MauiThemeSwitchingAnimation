#if ANDROID
namespace MauiThemeSwitchingAnimation.Services;

public class SafeAreaService : ISafeAreaService
{
    private readonly float _density;

    public SafeAreaService()
    {
        try
        {
            var context = global::Android.App.Application.Context;
            _density = context.Resources?.DisplayMetrics?.Density ?? 3f;
        }
        catch
        {
            _density = 3f;
        }
    }

    /// <summary>
    /// 从系统 dimen 资源获取物理像素值，再除以 density 转回 CSS 像素 / dp
    /// 因为 GetDimensionPixelSize 返回的是物理 px，而 CSS 的 1px = 物理 px / dpr
    /// </summary>
    private int GetDimenInCssPx(string resourceName)
    {
        try
        {
            var context = global::Android.App.Application.Context;
            var resources = context.Resources;
            if (resources == null) return 0;

            int id = resources.GetIdentifier(resourceName, "dimen", "android");
            if (id > 0)
            {
                int physicalPx = resources.GetDimensionPixelSize(id);
                return (int)(physicalPx / _density); // → CSS px
            }
        }
        catch { }
        return 0;
    }

    public int GetStatusBarHeight()
    {
        // 1. 从系统资源获取 → 转为 CSS px
        int fromRes = GetDimenInCssPx("status_bar_height");
        if (fromRes > 0) return fromRes;

        // 2. 兜底：24dp
        return 24;
    }

    public int GetNavigationBarHeight()
    {
        // 1. 从系统资源获取 → 转为 CSS px
        int fromRes = GetDimenInCssPx("navigation_bar_height");
        if (fromRes > 0) return fromRes;

        // 2. 兜底：48dp (三键导航)
        return 48;
    }
}
#endif
