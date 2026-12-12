# 第三方来源与许可

## Mist Todo

本项目基于用户提供的 Mist Todo v0.4.1-beta 程序进行重建与修改。

- 上游项目：https://github.com/MoonPie-Chloe/mist-todo
- 基准发布：https://github.com/MoonPie-Chloe/mist-todo/releases/tag/v0.4.1-beta
- 基准 EXE SHA-256：`0816ec6d99543151de0b736cab5165e0ede8f93a5d656d28e58ba699b7f46363`
- `reverse/assets`、`reverse/recovered.js` 和原图标为构建所需的提取材料；来源校验见 `reverse/来源与校验.json`、`reverse/extraction.json` 和 `reverse/icon-extraction.json`。

上游素材及提取内容的权利仍属于原权利人。本仓库未为这些内容另行授予 MIT、Apache 或其他开源许可，也不表示取得了将其重新许可的授权。

## 字体

自 v1.3.4 起使用 Windows 已安装的系统字体，安装包不再分发第三方字体。历史版本的字体声明和许可保留在相应版本的源码中。

## Microsoft WebView2

桌面宿主通过 NuGet 引用 `Microsoft.Web.WebView2`，依赖版本见 `src/Todo/Todo.csproj`。WebView2 SDK 与 Runtime 按 Microsoft 相应许可使用。
