# MauiThemeSwitchingAnimation

.NET MAUI Hybrid（Blazor WebView）主题切换动画演示项目，展示 7 种不同的深色/浅色主题切换方案。

## 技术栈

| 层 | 技术 |
|---|---|
| 框架 | .NET 10 + MAUI |
| UI 渲染 | Blazor Hybrid（BlazorWebView） |
| 动画引擎 | 原生 CSS / JS（无第三方动画库） |
| 主题系统 | CSS Custom Properties + `html.dark` 类切换 |
| 安全区域 | Android 原生 `SafeAreaService` + CSS `env(safe-area-inset-*)` + JS 兜底 |

## 7 种动画方案

| 方案 | 类型 | 技术原理 | 适用场景 |
|---|---|---|---|
| **CSS Transition** | 生产推荐 | `html.allow-transition` 下所有元素 `transition: background-color 0.6s ease` 等 | 最稳定，浏览器原生处理 |
| **Fade 淡入淡出** | 生产推荐 | 冻结旧页副本 → 整页 `@keyframes opacity` 淡出 → 露出新主题 | 通用，各平台表现一致 |
| **Slide 滑动** | 生产推荐 | 冻结旧页副本 → 横向 `translateX` 滑出，方向随切深色/浅色变化 | 有方向感的切换 |
| **View Transition API** | 创意实验 | `document.startViewTransition()` + 圆形 clip-path 展开 | 浏览器原生过渡 API |
| **VT Push-Pull** | 创意实验 | 切深色：View Transition API 圆形扩散；切浅色：clip-path 圆形收缩 | 双向不对称动效 |
| **3D Flip 翻转** | 创意实验 | 创建双面卡片 → `rotateY(180deg)` 3D 翻转 | 卡片式切换体验 |
| **Wipe 擦除** | 创意实验 | 冻结旧页副本 → `clip-path: inset()` 方向性擦除 | 有方向的擦除效果 |

## 架构

```
MauiThemeSwitchingAnimation/
├── MauiThemeSwitchingAnimation.csproj    # .NET 10 MAUI + Blazor Hybrid
├── MauiProgram.cs                        # DI 注入 SafeAreaService
├── MainPage.xaml                         # BlazorWebView 宿主页
├── Components/Layout/
│   └── MainLayout.razor                  # 完整 UI 布局 + Blazor 交互逻辑
├── Services/
│   ├── ISafeAreaService.cs               # 安全区域接口
│   ├── SafeAreaService.cs                # Android 实现（系统资源读取）
│   └── DefaultSafeAreaService.cs         # 非 Android 平台（返回 0）
├── wwwroot/
│   ├── index.html                        # 宿主 HTML（状态栏安全区 + Blazor挂载点）
│   ├── app.css                           # 基础样式 + .status-bar-safe-area
│   ├── css/theme.css                     # CSS 变量 + 布局 + 动画 + 响应式
│   └── js/theme.js                       # 核心引擎：7种动画 + 安全区域 + 公开 API
└── Platforms/
    ├── Android/MainActivity.cs
    └── ...
```

## 核心设计

### 主题变量系统

所有颜色通过 CSS 自定义属性定义，`html.dark` 类切换时所有引用变量的属性同步变化。

```css
:root {
  --bg: #f8f9fb;        /* 浅色背景 */
  --text: #1e1e2e;       /* 浅色文字 */
  --primary: #6366f1;    /* 主题色 */
  /* ... */
}

html.dark {
  --bg: #0f111a;         /* 深色背景 */
  --text: #e8eaf0;       /* 深色文字 */
  --primary: #818cf8;    /* 深色主题色 */
  /* ... */
}
```

### 动画引擎流程

所有 JS 驱动的动画遵循同一流程：
1. `removeAnimationOverlays()` — 清理上次残留
2. 冻结旧页（创建 `position:fixed` 全屏覆盖层，冻结所有颜色样式）
3. 将覆盖层加入 DOM，应用 `@keyframes` 动画
4. 调用 `toggleTheme()` 切换 `html.dark` 类
5. 动画结束后移除覆盖层和动态 `<style>`

### 安全区域处理

三层兜底，确保状态栏不被内容遮挡：

| 层级 | 机制 | 覆盖场景 |
|---|---|---|
| 原生层 | Android `SafeAreaService` 读取系统资源 | Android 真机 |
| CSS 层 | `env(safe-area-inset-top)` | iOS / 现代 Android |
| JS 层 | 检测 env 值 < 8px 时手动设置 24px/48px | 老设备 / 模拟器 |

### 移动端适配

响应式断点 `800px`：
- 隐藏左侧 Sidebar → 显示汉堡菜单 Drawer
- 隐藏顶部方法药丸 → 显示底部 Sheet 选择器
- 显示底部导航栏
- View Transition API 和 VT Push-Pull 两个方案因在移动端 WebView 中表现不稳定，自动隐藏且降级为 CSS Transition

## 支持的平台

| 平台 | 最低版本 |
|---|---|
| Android | API 24+ |
| iOS | 15.0+ |
| Mac Catalyst | 15.0+ |
| Windows | 10.0.17763+ |

## 构建与运行

```bash
# Windows (桌面)
dotnet build -f net10.0-windows10.0.19041.0
dotnet run -f net10.0-windows10.0.19041.0

# Android
dotnet build -f net10.0-android
# 然后部署 APK 或连接设备运行
```

## 键盘快捷键

| 按键 | 功能 |
|---|---|
| `T` | 切换主题（带动画） |
| `Escape` | 关闭 Sheet / Drawer |

## 已知问题处理

- **View Transition API 在旧浏览器不可用** → JS 自动降级为直接切换
- **Android 状态栏 `!important` 覆盖冻结样式** → 冻结时显式用 `setProperty(prop, val, 'important')` 加固
- **WebView 中 env(safe-area-inset-top) 不可用** → Android 原生服务获取并注入
