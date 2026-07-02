namespace MauiThemeSwitchingAnimation.Services;

/// <summary>
/// 获取系统安全区域（状态栏、导航栏）高度（像素）
/// </summary>
public interface ISafeAreaService
{
    /// <summary>状态栏高度（px）</summary>
    int GetStatusBarHeight();

    /// <summary>导航栏高度（px）</summary>
    int GetNavigationBarHeight();
}
