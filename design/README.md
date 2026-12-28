# 风格样稿源文件

## 四人联机飞行棋

在仓库根目录用 Node.js 24 运行 `npm ci`，之后用 `npm start` 启动。浏览器打开 [大厅](http://127.0.0.1:8767/)，手机在同一局域网打开终端列出的对应地址。若端口 8767 已被 Python 预览占用，先关闭预览，或设置环境变量 `PORT`。

约好一个四位房号，分别在大厅输入，或把等候页的「复制邀请链接」发给朋友。第一人入座时自动建桌。桌主可以在空位点「加入 AI」，也可以直接点「AI 补齐，马上开局」。AI 自动准备，开局前可以移除，让座给朋友。其他人都准备好后由桌主点「开始飞行」，桌主自己不用先准备。

棋盘会转到让自己坐在左下角，大屏保持原方向。掷骰和走法都在棋盘旁固定的操作区。桌主在等候页或结算页选地图。外面没有飞机时，连着 3 次没掷到 6，下一次必定是 6。

也可以点「大屏开桌」生成房号供手机加入，大屏不占座。对局中用同一浏览器、同一地址和房号重连。房间保存在服务进程内，全部断开 30 分钟后清理，服务重启后失效。

运行 `npm test` 检查规则、并发入座、重连和结算。联机房间在 `online/`，画面用 three.js（`npm ci` 会装好）。

- `maps.mjs`：四张地图的路线、航线和规则数字，服务端和页面共用。加地图就在这里加一项，再到 `scenes.js` 配画风、`maps/` 放一张缩略图。每圈格数除以 4 要余 1。
- `scenes.js`：每张地图的颜色、灯光、格子和小景。`board.js`：3D 棋盘、动画和点选。`toy.js`：两款 3D 游戏共用的积木、动物头像和骰子。

## 大富翁的 3D 城市

从大厅进大富翁时，`online/city3d.js` 接管 `design/src/scene.js` 的 `paintCity`，相机和原来的等轴测投影对齐；规则、点选、落点牌、小戏仍是 `design/src/` 的代码。设备打不开 3D 时自动退回平面画法。直接打开画板文件看到的也是平面版。

城市素材在 `online/cities.js`，和地图布局分开。加城市就照 `fuzhou` 写一份：四级房子、店面、树、地标、船和配色。

先看 [不乱的规矩.md](不乱的规矩.md)，每一桌都按它做、按它打分。

## 源码 `src/`

- `iso.js`：立体小引擎（投影、跟随镜头、贴片缓存、粒子、骰子）。
- 大富翁：`map.js` 地图和店面位置，`scene.js` 地面、格子、小地图、镜头聚焦，`zone1` 到 `zone5` 五个街区的景，`town.js` 房子、花灯、龙舟，`figure.js` 会走路和骑车开车的人物，`sprite.js` 用画好的零件当人物，按关节摆动作（阿敏的零件由 `art-in/amin/amin.py` 画出并写进 `amin.js`，三辆车由同目录的 `ride.py` 写进 `aminride.js`；其余七个男角色由 `art-in/cast/cast.py` 写进 `cast.js`，正面和表情的原画在 `art-in/draft/men.py` 和 `trio.py`；路人还是 `figure.js` 的木偶），`arcade.js` 全员小戏的公用架子和福州两个新小戏（西藏的在 `tibet/toys.js`、`tibet/games.js`），`bags.js` 开局锦囊，`crew.js` 花名册、开局选人、画像和四个新人的本事，`icons.js` 界面图标，`ui.js` 选项配图、头像和界面排布（样式在 `build.py` 的 `SKIN`），`shops.js` 百货行、车行、戏台、空的大地皮，`trades.js` 客栈、车马行、戏园、茶楼，`play.js` 规则和回合，`more.js` 车、商店、行情、路人、委托、天气和小戏，`art/` 牌面插画（改完运行 `node preview/art2js.mjs` 生成 `art.js`），`Tycoon.tpl.html` 页面。
- 大富翁换地图：规则共用一份，每张图不一样的数和说法放在 `play.js` 的 `tables()` 里，`M` 是路口、小地图、起始位置，`W` 是文字。西藏在 `tibet/`，是继承 `Component` 的 `Tibet` 类，只写和福州不同的方法；`chart(id)` 负责换图。网址加 `?who=amin&map=tibet` 可以直接开。再加一张图：照 `tibet/` 建一个文件夹，在 `maps()`、`chart()` 和 `build.py` 里登记。
- 飞行棋：`season.js` 四季画法，`air.js` 棋盘几何、机位和每帧绘制，`fly.js` 规则和回合，`Flying.tpl.html` 页面。
- 麻将：`face.js` 牌面，`mj.js` 单机练习的规则和回合。
- 座位和观战席：`seats.js`，麻将、掼蛋共用。
- 扑克：`cards.js` 牌面，`gd.js` 掼蛋、`bluff.js` 唬牌的规则和回合。
- 其余 `*.dc.html` 是各自的画板。

大富翁的 `Tycoon` 和 `TycoonPortrait` 是同一套内容，横竖两套样式都在页里（`build.py` 的 `scope()` 加上 `.land` / `.port` 前缀），`ui.js` 的 `arrange()` 看窗口宽高决定用哪套，转屏不换页。`online/fit.js` 负责铺满窗口、定缩放，并把刘海占的边写成 `--sl --sr --sb`。地图缩放在 `play.js` 的 `scale()` `magnify()`，街册在 `ui.js` 的 `atlas()` `peepView()`。地址后加 `?fixed` 看原尺寸。

麻将、掼蛋、唬牌从大厅进的是立体牌桌 `online/play.html`：`play.js` 把局面摆上桌、接收操作，`table3d.js` 画牌桌和牌，`faces.js` 画牌面。五款共用的音效在 `online/sound.js`，掼蛋的火花、大字、炸弹在 `effects.js`。大富翁规则代码里的 `fx()`、`cue()` 是出声点：手绘版由 `src/sfx.js` 出声、`src/noise.js` 合成，3D 和电视版由 `online/city3d.js` 接到 `online/sound.js`。脚步和竞价不用在规则里写，`listen()` 每帧看局面自己出声；人物开口要写 `this.speak(p, '场合')`，它同时写气泡和放录音，词在 `src/lines.js`，录法见 `voices/tycoon/make.mjs`。规则仍是上面的 `mj.js`、`gd.js`、`bluff.js`，由 `online/server.mjs` 拼成模块。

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

大富翁手绘版的画布清晰度由 `iso.js` 的 `E.sharp` 管（上限倍数，不设就是原来的 2 倍），实际倍数取 `fit.js` 给的 `boardRatio`。布景颜色统一过 `E.tone` 调浓，格子、房子和人物不过。街色在 `map.js`，格子画法在 `scene.js` 的 `tile`。
