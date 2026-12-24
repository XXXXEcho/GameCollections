# 风格样稿源文件

先看 [不乱的规矩.md](不乱的规矩.md)，每一桌都按它做、按它打分。

## 源码 `src/`

- `iso.js`：立体小引擎（投影、跟随镜头、贴片缓存、粒子、骰子）。
- 大富翁：`map.js` 地图和店面位置，`scene.js` 地面、格子、小地图、镜头聚焦，`zone1` 到 `zone5` 五个街区的景，`town.js` 房子、花灯、龙舟，`figure.js` 会走路和骑车开车的人物，`shops.js` 百货行、车行、戏台、空的大地皮，`trades.js` 客栈、车马行、戏园、茶楼，`play.js` 规则和回合，`more.js` 车、商店、行情、路人、委托、天气和小戏，`art/` 牌面插画（改完运行 `node preview/art2js.mjs` 生成 `art.js`），`Tycoon.tpl.html` 页面。
- 飞行棋：`season.js` 四季画法，`air.js` 棋盘几何、机位和每帧绘制，`fly.js` 规则和回合，`Flying.tpl.html` 页面。
- 麻将 `face.js`、扑克 `cards.js`、其余 `*.dc.html` 是各自的画板。

`build.py` 在本目录运行，把 `src/` 拼成 `canvas/project/` 里的画板。大厅 `Main` 和房间 `Room` 直接在 `canvas/project/` 里改。`alt/` 是飞行棋另外两种画风的图。

## 工具 `preview/`

- `serve.py`：本地预览。在 `preview/` 里运行 `python serve.py ../canvas/project .`，打开 `http://localhost:8767/Tycoon.dc.html`。
- `shot.mjs`：不开窗口截图，可以先跑几步脚本再拍。
- `clutter.py`：给截图的“乱”打分，抢眼块不超过 25。
- `simulate.js`：快速自动对局查错。加 `me` 参数时由程序替真人随机点按钮。
- `monkey.mjs`：在真浏览器里快速打牌，随机点屏幕上看得见的按钮和地图，抓画图报错。`simulate.js` 只跑规则不画图，改了画面要跑这个，早市、茶市、夜市各跑一次。
- `pace.js`：大富翁电脑连打很多天，报告时长、收租、座次胜率、各种车用了多少回合。一次跑 25 天，要更多就同时开几个。

## 画布运行环境的一个坑

画布会给模板里的文字多包一层 `span`，所以样式里不要写“某某里面的所有 span”，要写直接下级（`.opt>span`）。拿不准时，把画布的 `artifact-type/dc-runtime.js` 存成 `support.js` 和画板放在同一个文件夹，再用 `shot.mjs` 拍，就是真环境的样子。
