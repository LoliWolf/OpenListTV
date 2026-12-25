# OpenList TV

轻量原生 Android 客户端，为电视、投影和遥控器设计。

[下载 1.0.1](https://github.com/LoliWolf/OpenListTV/releases/tag/v1.0.1) · [使用说明](docs/USAGE.md) · [更新内容](docs/releases/1.0.1.md) · [飞书知识库](https://my.feishu.cn/wiki/LojHwxGlOiAofDk2JLocRIYinnb)

## 功能

- 多站点账号密码登录、目录密码、只读浏览、排序，以及当前目录搜索和类型筛选。
- 图片、音乐、视频播放，支持 HLS、音轨与字幕选择、画面比例、图片缩放旋转和遥控长按快进退。
- 顺序遍历、随机游走、全目录树随机和超大库公平抽样四种轮播；图片提前解码、直接切换，可定时停止。
- 大目录索引复用与不打断播放的前台刷新；单文件下载后可离线打开或导出。
- 遥控焦点、横竖屏与触控、系统深浅色；有界缓存与内存预算，正常覆盖升级保留配置。

Android 6.0+；按设备能力播放 4K 与 HDR，不做本地视频转码。更新请直接覆盖安装，不要先卸载。

## 截图

以下为 1.0.1 实际签名 Release 应用截图；演示资源由本地程序生成，不包含私人文件。

<p>
  <img src="docs/screenshots/1.0.1/landscape-browser.png" width="48%" alt="横屏资源浏览与缩略图">
  <img src="docs/screenshots/1.0.1/landscape-player.png" width="48%" alt="横屏图片轮播与精简控制条">
</p>
<p>
  <img src="docs/screenshots/1.0.1/portrait-browser.png" width="280" alt="竖屏资源浏览">
  <img src="docs/screenshots/1.0.1/portrait-setup.png" width="280" alt="竖屏分层轮播设置">
</p>

## 开发

JDK 17、Android SDK 36 / Build Tools 36.0.0：

```sh
./gradlew :core:test :data:testDebugUnitTest :app:assembleDebug
```

[开发与签名](docs/BUILDING.md) · [架构与接续上下文](AGENTS.md) · [项目及第三方声明](NOTICE.md)
