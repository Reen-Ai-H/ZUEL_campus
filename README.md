# 南湖小世界 · ZUEL_campus

从文泰楼下出发，骑小青去西苑摆摊，给第一位同学做一份微辣、不要香菜的烤冷面。

[![文泰楼下的车棚和小猫](docs/campus.jpg)](docs/campus.jpg) | [![在西苑做第一份烤冷面](docs/stall.jpg)](docs/stall.jpg)
:---:|:---:
文泰车棚 | 西苑出摊

这是以中南财经政法大学南湖校区为原型的个人游戏。用电脑浏览器游玩，进度保存在当前浏览器里。下面两种启动方式任选一种。

## 交给 AI 助手

把下面整段复制给能在你电脑上操作终端的 Agent。

```text
请帮我在本机运行《南湖小世界》。
仓库是 https://github.com/Reen-Ai-H/ZUEL_campus.git
先检查 Git、Node.js 24 或更高版本和 npm，缺少时从官方渠道安装。
如果已有项目，就进入包含 package.json 的目录，保留我的所有修改。
否则把仓库克隆到新的 ZUEL_campus 文件夹并进入。
运行 npm ci，再运行 npm run dev，保持服务运行，只允许本机访问。
用浏览器打开终端打印的 Local 地址，确认看到文泰车棚，按 M 能打开活动菜单。
遇到错误请排查并重试。无法操作浏览器时，告诉我还需要手动检查什么。
最后告诉我项目位置、访问地址、如何停止和下次怎样启动。
```

## 自己动手

1. 安装 [Node.js](https://nodejs.org/zh-cn/download)（24 或更高版本，含 npm），然后重新打开终端。
2. [下载 ZIP](https://github.com/Reen-Ai-H/ZUEL_campus/archive/refs/heads/main.zip) 并解压。打开能看到 `package.json` 的文件夹，在这里打开终端。Windows 可以在文件夹地址栏输入 `cmd` 后回车。

   如果装了 [Git](https://git-scm.com/downloads)，也可以用下面两行代替第 2 步。

   ```sh
   git clone https://github.com/Reen-Ai-H/ZUEL_campus.git
   cd ZUEL_campus
   ```

3. 在终端逐行运行，等第一条执行完再输入第二条。

   ```sh
   npm ci
   npm run dev
   ```

4. 用 Chrome 或 Edge 打开终端里 `Local` 后的网址，通常是 **http://127.0.0.1:5173/**。第一次加载需要一点时间。看到文泰车棚后按 **M**，选择「西苑出摊」试试。

**下次启动**只需在项目目录运行 `npm run dev`。游玩时保持终端打开，结束后按 `Ctrl+C` 停止服务。

**进不了游戏？** 请从上面的网址进入，直接双击 `index.html` 无法运行。如果画面一直空白，检查浏览器是否开启硬件加速并支持 WebGL 2。

## 怎么玩

用 **WASD** 走动，拖动鼠标环顾四周。靠近车、猫或摊位按 **F** 互动，按 **Q** 切换目标。**G** 打开地图，**M** 选活动，**Esc** 返回。

想改地图、加菜或发布网页版？看[开发指南](docs/development.md)和[素材说明](docs/credits.md)。

地图数据部分来自 [© OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，按 ODbL 提供。场景经过艺术化处理，项目与校方无隶属关系。
