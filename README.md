# 标题栏时钟（Header Clock）

一个简约的 DeepSeek Harness（DSH）插件：在会话界面右上角显示当前时间，并内置番茄钟。

## 简介

插件会把一个小组件注入到会话标题栏的工具区（`conversation.session.header.utilities`）：

- **当前时间**：24 小时制本地时间，精确到秒，按整秒对齐刷新。
- **番茄钟**：点击时间即可展开面板，支持常用时长预设和自定义时长。
- **简约外观**：默认只显示时间；计时开始后，旁边出现倒计时。面板跟随系统主题配色，不遮挡标题栏。

界面使用中文 / 英文文案，会跟随 DSH 的语言设置；即使宿主没有提供语言服务，也会根据页面语言回退到内置词典。

## 功能

- 时间显示：`HH:MM:SS`（本地时间，24 小时制）。
- 预设时长：15、30、60、120、180 分钟。
- 自定义时长：1–1440 分钟，输入数字后点击「开始」或按 Enter。
- 计时控制：开始、暂停、继续、重置。
- 状态提示：运行时显示倒计时，暂停时置灰，结束时显示「时间到」并播放提示音（需浏览器允许音频播放）。
- 倒计时状态在切换会话、关闭面板后继续运行；关闭面板可点击外部区域或按 Esc。

## 安装

推荐使用 GitHub 仓库地址在线添加；也可下载压缩包并解压后以本地目录导入安装。插件未发布到 npm，因此不能使用 npm 包名安装。

### 方式一：dshdesktop 图形界面（推荐）

1. 打开 dshdesktop，在插件界面点击「添加插件」。
2. 在「输入插件的包名、GitHub 仓库地址或本地目录路径。」输入框中，按你获取插件的方式填写：
   - **GitHub 仓库地址（推荐）**：`https://github.com/BetterCoderCS/DSH-HeaderClock`。
   - **本地压缩包**：先下载仓库压缩包并解压，再填写解压后包含 `package.json` 的插件根目录的绝对路径，例如 `D:\DSHTest\header-clock`。
3. 确认添加，然后重启 dshdesktop，创建或打开对话即可看到标题栏时钟。

> 本插件未发布到 npm，请**不要使用 npm 包名**安装；推荐选择 GitHub 仓库地址，也可使用本地目录路径。

### 方式二：命令行

前置条件：已安装 DeepSeek Harness，且 `dsh` 命令可用：

```bash
dsh --version
```

在**本项目的上级目录**执行，将插件加入你实际使用的 profile（把 `<profile>` 换成 `desktop`、`web` 或其他 profile 名）：

```bash
dsh plugin --profile <profile> add ./header-clock
```

例如桌面版：

```bash
dsh plugin --profile desktop add ./header-clock
```

首次安装某个 profile 时，`dsh plugin` 会自动初始化该 profile 并把插件登记到 `dsh.profile.bundles`。建议安装前完全退出正在运行的 DSH 桌面版，避免配置被覆盖。

验证配置层是否挂载成功（不要先启动 DSH）：

```bash
dsh --profile <profile> --dump-config
```

输出中应能看到 `# == @local/header-clock` 这一层。然后正常启动 DSH：

```bash
dsh --profile <profile>
```

## 使用

1. 启动 DSH 并创建或打开一个对话。
2. 会话标题栏右上角会显示当前时间，例如 `18:42:07`。
3. 点击时间，打开番茄钟面板。
4. 选择一个预设时长，或输入自定义分钟数并点击「开始」。
5. 计时期间可暂停、继续或重置；面板会显示剩余时间，标题栏时间旁也会同步显示倒计时。
6. 时间结束后显示「时间到」并播放提示音；点击「重置」或选择新的时长可再次开始。

## 卸载

```bash
dsh plugin --profile <profile> remove @local/header-clock
```

该命令会同时移除依赖和对应的配置层。

## 项目结构

```text
header-clock/
├── index.js            # Host 入口（空 apply，仅用于注册 bundle）
├── client.js           # 客户端组件：时钟、番茄钟与面板
├── cordis.patch.yml    # bundle patch：插入 header-clock 插件行
├── locale/             # 中英文词条
├── icon.svg            # 插件图标
├── test/smoke.mjs      # 冒烟测试
└── package.json        # bundle 清单（dsh.bundle）
```

运行测试：

```bash
node test/smoke.mjs
```

## 许可证

[MIT](./LICENSE) © BetterCoderCS
