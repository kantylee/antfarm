# 互動發光蟻巢 AntFarm

把地下多腔室發光蟻巢剖面搬進瀏覽器的跨屏微生態飼育箱。工蟻會釋放快／慢雙層費洛蒙軌跡（`toFood` 與 `toHome`），用雙觸角採樣自動收斂出最短覓食路徑，並擁有蟻后核心室、卵幼育嬰室、倒掛蜜罐儲蜜室與發光共生菌圃。

- 線上試玩（部署後）：`https://antfarm.kantylee.workers.dev/`
- 手機 3D 道具箱：`https://antfarm.kantylee.workers.dev/jar`

## 特色玩法

- **雙費洛蒙梯度尋路 ＋ 手繪引導軌**：工蟻空手循 `toFood` 費洛蒙覓食（近距自動防繞圈鎖定餌料），搬運回巢時循 `toHome` 歸巢；按住畫布或手機觸控板即可手繪發光費洛蒙路徑引導蟻群排隊！
- **8 種奇特發光螞蟻圖鑑**：金琥珀蜜罐蟻、翠葉切葉蟻、皇家巨顎行軍蟻、藍琉璃織葉蟻、赤焰火蟻、撒哈拉銀蟻、紫晶彈顎猛蟻、星塵幽靈蟻（吸食餌料後半透明腹部會染上該餌料光澤）。
- **5 大階級分工與 4 大地下腔室**：蟻后產卵、護士照料幼蟲與繭、蜜罐儲蜜蟻倒掛儲蜜、切葉蟻搬回玫瑰葉培育發光共生菌圃、巨顎兵蟻對抗外來偵察蟻。
- **手機 3D 糖蜜道具箱**：傾倒 5 款餌料（琥珀花蜜、星光方糖、鮮嫩玫瑰葉、高蛋白果仁、螢光藍甘露）、手繪費洛蒙筆、地下聚光暖燈、保濕噴霧與敲擊警戒波。
- **全息鏡像模式**：純黑底垂直翻轉顯示，搭配 40mm 45° 分光稜鏡或三角錐體驗懸浮地下發光蟻巢。

## 本機執行

```bash
python3 server.py
```

（預設 HTTP `:8080`、HTTPS `:8443`，支援環境變數 `ANTFARM_HTTP_PORT` 與 `ANTFARM_HTTPS_PORT`。）

## 同系列生態缸

[魚缸 Aquarium](https://github.com/kantylee/aquarium) · [爬蟲 Terrarium](https://github.com/kantylee/terrarium) · [鳥舍 Aviary](https://github.com/kantylee/aviary) · [甲蟲 Beetle](https://github.com/kantylee/beetle) · [蝴蝶 Butterfly](https://github.com/kantylee/butterfly) · **蟻巢 AntFarm**
