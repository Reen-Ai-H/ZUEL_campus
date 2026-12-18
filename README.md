<p align="center">
  <a href="https://reen-ai-h.github.io/ZUEL_campus/"><img src="docs/nanhu.webp" width="100%" alt="南湖小世界 · ZUEL Campus，骑着小青去西苑"></a>
</p>

<h3 align="center">回到中南财，再下课一次。</h3>

<p align="center">
  <a href="https://zuel-campus-xvmai-d1grww3kw98852ee1.webapps.tcloudbase.com/"><img src="docs/play-cloudbase.svg" width="156" alt="腾讯云 CloudBase 试玩"></a>
  <a href="https://reen-ai-h.github.io/ZUEL_campus/"><img src="docs/play.svg" width="156" alt="GitHub Pages 试玩"></a>
</p>

<p align="center">
  电脑浏览器直接玩　·　首次加载约 80 MB<br>
  腾讯云首次访问时，等 3 秒后点「确定访问」。
</p>

## 今天去哪儿？

《南湖小世界》是一款以中南财经政法大学南湖校区为原型的 3D 校园游戏。

从文泰楼下借辆小青，骑到西苑支起摊车。第一位同学已经在等了。

> “老板，烤冷面加蛋，微辣，不要香菜。”

| [![骑小青穿过文泰楼前的林荫道](docs/ride.webp)](docs/ride.webp) | [![按同学的口味在铁板上做烤冷面](docs/griddle.webp)](docs/griddle.webp) | [![在湖边的草地音乐会跟着乐队跳舞](docs/concert.webp)](docs/concert.webp) |
| :---: | :---: | :---: |
| **骑上小青** | **西苑出摊** | **南湖开唱** |

按 <kbd>M</kbd> 打开「南湖一日」，直接选上面的活动。想自己逛逛，用 <kbd>WASD</kbd> 移动，拖动鼠标看四周。

<kbd>F</kbd> 互动　 <kbd>Q</kbd> 切换目标　 <kbd>G</kbd> 地图　 <kbd>Esc</kbd> 返回

## 在自己的电脑上运行

[腾讯云 CloudBase](https://zuel-campus-xvmai-d1grww3kw98852ee1.webapps.tcloudbase.com/) 和 [GitHub Pages](https://reen-ai-h.github.io/ZUEL_campus/) 都可以直接玩。两个入口的存档各自独立，想接着玩请用上次的浏览器和入口。

想改代码或在本地玩，选一种方式展开。

<details>
<summary><strong>让 Agent 帮你启动</strong>　·　复制一段提示词</summary>

把下面整段交给能在你电脑上运行终端命令的 AI 助手。

```text
请帮我在本机运行《南湖小世界》。
项目地址是 https://github.com/Reen-Ai-H/ZUEL_campus.git

1. 检查 Git、Node.js 24 或更高版本和 npm。缺少时从官方渠道安装。
2. 如果已经下载了项目，进入包含 package.json 的项目目录，保留我的修改。
   否则克隆到新的 ZUEL_campus 文件夹并进入，不要覆盖已有文件。
3. 依次运行 npm ci 和 npm run dev。只允许本机访问，保持服务运行。
4. 用浏览器打开终端显示的 Local 地址，确认能看到文泰车棚，
   并按 M 验证活动菜单能打开。如果报错，排查后重试。
5. 告诉我项目位置、访问地址、怎样停止和下次怎样启动。
   如果你不能操作浏览器，请说明哪些步骤还需要我手动验证。
```

</details>

<details>
<summary><strong>自己动手安装</strong>　·　下载 ZIP 或使用 Git</summary>

**1. 安装 Node.js**

从 [Node.js 官网](https://nodejs.org/zh-cn/download) 安装 24 或更高版本，安装包已包含 npm。安装完成后，重新打开终端。

**2. 下载项目，任选一种方式**

- **下载压缩包**　[下载 ZIP](https://github.com/Reen-Ai-H/ZUEL_campus/archive/refs/heads/main.zip) 并解压，进入能看到 `package.json` 的文件夹。在 Windows 上，点击文件夹地址栏，输入 `cmd` 并回车，就能在这里打开终端。
- **使用 Git**　安装 [Git](https://git-scm.com/downloads) 后，在准备存放项目的目录打开终端，执行以下命令。

  ```sh
  git clone https://github.com/Reen-Ai-H/ZUEL_campus.git
  cd ZUEL_campus
  ```

**3. 启动游戏**

在项目目录里逐行执行，等第一条完成后再输入第二条。

```sh
npm ci
npm run dev
```

**4. 打开校园**

在 Chrome 或 Edge 打开终端里 `Local` 后面的网址，通常是 `http://127.0.0.1:5173/`。看到文泰车棚后，按 <kbd>M</kbd> 选择「西苑出摊」，试着做第一份烤冷面。

游玩时保持终端打开。结束后按 <kbd>Ctrl</kbd> + <kbd>C</kbd> 停止服务。下次回到同一目录，运行 `npm run dev` 即可。

</details>

<details>
<summary><strong>常见问题</strong>　·　启动、画面与存档</summary>

- **页面空白**　请用终端给出的网址进入，直接双击 `index.html` 无法启动。检查浏览器是否启用了硬件加速并支持 WebGL 2。
- **提示找不到 npm**　重新打开终端，运行 `node -v` 和 `npm -v` 检查安装。Windows 上如果 PowerShell 阻止脚本运行，可在命令提示符里执行以上命令。
- **进度不见了**　腾讯云、GitHub 和本地版分别保存进度。请用上次的浏览器和网址打开，本地版的端口也要相同。

</details>

---

**你还记得西苑哪家店？** 欢迎在 [Issues](https://github.com/Reen-Ai-H/ZUEL_campus/issues) 留下店名、位置和你记得的细节。

[开发指南](docs/development.md)　·　[素材与音乐来源](docs/credits.md)　·　[回到校园 ↗](https://reen-ai-h.github.io/ZUEL_campus/)
