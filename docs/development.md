# 开发指南

使用 Node.js 24 或更高版本。在仓库根目录执行 `npm ci` 安装锁定的依赖，再用 `npm run dev` 启动 Vite。修改源码并保存后，回到浏览器查看变化。

## 从一次小改动开始

打开 [src/play.js](../src/play.js)，找到 `routes` 中「文泰车棚」的介绍，把「找两只小猫」改成自己的文案。保存后按 **M** 查看。要加新活动，还要在同一文件中接入开始、更新和退出逻辑。

| 想改什么 | 先看这里 |
| --- | --- |
| 启动流程、界面、键鼠操作 | [main.ts](../src/main.ts)、[hud.ts](../src/hud.ts)、[input.ts](../src/input.ts) |
| 校园地形、道路、地标 | [survey.ts](../src/survey.ts)、[terrain.ts](../src/terrain.ts)、[geography.ts](../src/geography.ts) |
| 街景和摊车摆放 | [market/](../src/market/)、[layout.ts](../src/layout.ts)、[griddle/](../src/griddle/) |
| 菜价、亲自出摊、自动出餐 | [recipes.js](../src/recipes.js)、[service.js](../src/service.js)、[orders.ts](../src/orders.ts) |
| 骑行、环校赛、音乐会 | [fleet.js](../src/fleet.js)、[circuit.js](../src/circuit.js)、[concert.js](../src/concert.js) |

修改路网或碰撞边界后，运行 `npm run map:paths`，把更新的 `src/roads.generated.js` 一起提交。不要手改这个生成文件。

三维模型在 [public/](../public/) 下，格式为 GLB。贴图在 [public/surface/](../public/surface/)。默认直接使用 WebP。需要测试 BC7 显存压缩时，可按 [texture_blocks.py](../tools/texture_blocks.py) 开头的说明生成可选缓存，再重启开发服务。普通运行和构建无需 Python。

## 检查和发布

```sh
npm test
npm run build
npm run preview
```

第一条运行规则测试，第二条检查类型并生成 `dist/`，第三条在本地预览构建结果。打开终端给出的网址，检查能否进校园、出摊和播放音乐。

部署静态网站时选择 Node.js 24，安装命令为 `npm ci`，构建命令为 `npm run build`，发布目录为 `dist`。保留目录结构，子目录网址以 `/` 结尾。游戏无需后端服务。更换浏览器、域名或端口后，旧进度不会自动迁移。
