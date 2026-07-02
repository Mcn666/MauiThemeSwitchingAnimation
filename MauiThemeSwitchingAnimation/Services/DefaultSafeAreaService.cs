using MauiThemeSwitchingAnimation.Services;

namespace MauiThemeSwitchingAnimation.Services;

/// <summary>
/// 非 Android 平台的安全区域——返回 0，由 CSS env() 或 JS 兜底处理
/// </summary>
public class DefaultSafeAreaService : ISafeAreaService
{
    public int GetStatusBarHeight() => 0;
    public int GetNavigationBarHeight() => 0;
}
