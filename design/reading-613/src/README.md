# 怎样校订一篇

[回到总览](../README.md)　·　[按顺序找唐诗](../tang.md)　·　[按顺序找宋词](../song.md)　·　[网页目录](../../../docs)

## 从一首诗开始

例如，唐诗第 4 首是[李白《月下独酌》](https://shijing-tangsong.netlify.app/?poem=t1004)。表中的 `T4` 是书内编号，网址中的 `t1004` 是发给读者的固定标识。[底本索引](text/base.json)把两者对应起来，也记录题名、作者、原文分句、题序和影印页。[逐篇稿](book/T4.txt)存放这首诗的译文、注释、赏析、故事、入戏等内容。

书内编号和网址需要分开看。早期 51 篇保留原来发出的链接。例如，《鹿柴》在书内是 `T217`，网址仍用 `t1`。这些作品的内容在[早期合稿](old/lore.json)里，按网址标识查找。编排时还会在 [editor.py](editor.py) 中据本次底本调整《洞仙歌》等个别篇目的小序和说明。

### 新增 562 篇的逐篇稿

第一行是给编排程序的说明。以 [张九龄《感遇二首·其一》](book/T1.txt) 为例。

```text
@T1 4 T2 兰 qhx16 2465.3562 自芳
```

依次是书内编号、重点句序号、对读篇目、画面意象、乐器及循环秒数、旋律、曲名。下方每一行对应原文一个译注单元，用前两个半角空格分隔译文、注词和解释。原文字词或分段如有改动，需一并核对译注行数和顺序。

少量篇目在开头还有 `!` 校改行或 `+` 别名行。校改以 `原文=改文` 记录，多组改动用半角空格分开。左边的 `§` 代表换行，右边的 `~` 代表新分句，`_` 代表删去该段。采用这种方式可以回查原来录文。

末尾六行以 `赏、事、戏、问、系、地` 起头，字段间用半角竖线分隔。

| 行 | 内容 |
|---|---|
| 赏 | 小标题和两段赏析 |
| 事 | 小标题和两段文化或历史背景 |
| 戏 | 剧名、叙述者、三幕。每幕用 `~` 分隔幕名和独白，用 `/` 分开语句。文学演绎和史实分开写。 |
| 问 | 本篇问题及回答 |
| 系 | 关系名、关联人物和依据。叙述主体与署名不同的，在最前面补入主体。 |
| 地 | 地名、时间提示、事件名和解释。地点没有依据时用 `?`。 |

### 相关文件

| 用途 | 文件 |
|---|---|
| 篇题、阕与叠的分界、搜索异文 | [标题](text/titles.txt) · [分段](text/sections.txt) · [搜索](text/search.txt) |
| 新增作者、字和号、地点 | [作者](text/authors.txt) · [别名](text/names.txt) · [地名](text/locations.txt) |
| 原有作者与地点 | [作者](old/persons.json) · [地名](old/places.json) |
| 选本与延伸阅读 | [底本影印](text/books.json) · [典籍](text/verified.json) · [逐篇延伸阅读](text/works.json) · [对读与互引](text/see.txt) |
| 构图 | [横竖屏取景](art/focus.txt) · [画面色值](check/artdata.json) · [已发布插图](../../../docs/paint) |
| 配乐 | [旋律](scores/patterns.json) · [完整分谱](scores/suite.txt) · [演奏记录](scores/analysis) · [采样出处](scores/samples/README.md) |

取景表每行从所标篇号起顺序排列。前四位分成两组，每组两位，记录竖屏画面重心的横纵百分比。斜线后的两位可选，用于宽屏画面的纵向对齐。例如 `8538/30` 的竖屏重心为横向 85%、纵向 38%，宽屏背景纵向对齐为 30%。原 51 篇沿用单独构图，取景表略去它们的编号。

## 生成与核对

日常校改只需 Python 3.11 或更高版本的标准库，已有的画和音乐都在 `docs`。以下命令从仓库根目录执行。请保留版本记录，改完后核对生成的差异。

```sh
python3 -B design/reading-613/src/build.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

打开浏览器访问 `http://127.0.0.1:8000/`。先点书、看目录，再试单篇、译注、入戏、问诗、时空和听曲。用 `Ctrl+C` 结束本地预览。浏览器读取分册资料时需要本地服务。

生成命令会检查篇序、分句与译注数、对读、出处、编曲和地名，再更新 `docs/reader` 下的目录、分册及曲目，另更新此处的两份 Markdown 目录。分册以每 12 篇为一组，早期内容留在索引中。若设置环境变量 `SHIJING_SITE` 为一份完整 `docs` 副本的绝对路径，可在副本内试编。请避免直接改写生成的 `lore.js`、`suite.js` 和 `reader/pages`。

### 人物、地名和年表

生成命令会用各篇的时空资料生成 [跨书索引](../../../docs/reader/explore.json)。人物按选本的署名归集，名录摘句优先取 [选句表](text/portraits.txt)，其余从首篇取句。程序逐条检查选句能在本篇原文中找到。年表只把时间栏明列公元年份的记录排入纪年，保留「约」「前后」等字样。地点未详的条目仍可在年表或单篇里读到。

修改选句所用的篇目、配画或作者顺序后，运行 `python3 -B design/reading-613/src/explore.py --thumbnails` 更新人物缩略图，需要 ImageMagick 7。圆图是作品配画的局部。人物页和年表的横幅保存在 `docs/art/scrolls.webp`。

[全图导出程序](cartography.py)只在更换底图时使用。底图来自 Natural Earth 1∶5000 万的陆地、河湖中心线和地形晕渲，裁切范围是东经 54° 至 158°、南纬 6° 至北纬 72°。成品文件已随站保存，浏览时无需调用地图服务。

校改后可从双书页分别点「人物」「地图」「年表」，检查首次进入时没有打开诗词或记入最近阅读。再从其中一处打开作品，检查篇内「时空」只显示相关材料，返回后原筛选与浏览位置仍在。

### 音乐与字形

只需调整文字时无需重做音乐。若要改动新曲，先编辑逐篇稿第一行并执行 `build.py`。在有 FFmpeg 及 [Python 音频依赖](scores/requirements.txt) 的环境中，可用以下命令重新编排，再单独试听其中一曲。

```sh
python3 design/reading-613/src/scores/arrange.py
python3 design/reading-613/src/scores/render.py t1004
```

分谱中 `q z x d` 分别表示琴、筝、箫、笛，`p h` 为按音、泛音，`b k u w` 为钟、木拍、鼓和滴水。旋律以五个音级为一组，用点号分句。程序按动机、乐器、意象和时长安排入拍、气口、音色及余响。渲染会更新 `scores/analysis`，母带保存在 `scores/masters`，供网页使用的 FLAC 和 MP3 在 `scores/mixes`。试听循环衔接后再将对应的两份文件复制到 `docs/sound`。早期曲目见[原分谱与手记](../../reading-51/README.md)。

新增罕用字时可更新字形子集。安装 FontTools 与 Brotli，设置 `MA_SHAN_ZHENG_TTF` 和 `NOTO_SERIF_CJK_TTC` 为马善政楷书及 Noto Serif CJK Regular 字体文件的绝对路径。在 `build.py` 之后运行 `python3 design/reading-613/src/fonts.py`。脚本使用 Noto 集合中序号 2 的简体字形。

如需补制人物及地点的毛笔字形，在更新常规字形后运行 `python3 -B design/reading-613/src/explore.py --names-font "$MA_SHAN_ZHENG_TTF"`。对于字体未收的字，核对 `docs/reader/explore.js` 的 `calligraphy` 字表，确保整个名字用宋体显示。

文字录入、简繁检索、插图、地图、乐器采样和许可说明见[资料来源](../../../docs/credits/sources.txt)。
