# 青岚山的音乐与音效

游戏内的音乐、动作声和菜单反馈均取自作者标注为 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 的素材包。游戏只读取随包发布的 FLAC，运行时无需访问素材网站。

## 配乐

BiteMe Games 发布的 [Chinese Game Music v1.0](https://bitemegames.itch.io/chinese-game-music) 提供古筝、笛子和鼓的武侠配乐。下载包为 `Chinese Game Music v1.0.zip`，SHA-256 为 `95b4bc12ca27761f8787b8f5570ed2f0f9a74b90554642d6843e67c3bff8c779`。

| 场景 | 原始文件 | 随游戏分发 | 处理 |
| --- | --- | --- | --- |
| 山门与经营 | Lotus Pond - Loop.wav | [lotus-pond.flac](lotus-pond.flac) | 完整 64 秒循环 |
| 对战 | Dragon Dance - Loop.wav | [dragon-dance.flac](dragon-dance.flac) | 取开头约 6.86 秒，最后 0.55 秒淡出，配合战斗演出 |

两首曲子均从 48 kHz、24 位双声道 WAV 转成 24 kHz、16 位双声道 FLAC。转码后保留音乐标题与作者信息。山门音乐播放到战斗开始时保留位置，战斗结束后淡入续播。

## 音效

Kenney Vleugels（Kenney.nl）的 [Impact Sounds](https://kenney.nl/assets/impact-sounds) 与 [RPG Audio](https://kenney.nl/assets/rpg-audio) 都采用 CC0。原始 OGG 与作者许可来自 [GeorgeQLe 的公开镜像](https://github.com/GeorgeQLe/assets-sfx-combat/tree/9662dc1bed3b06ae753045915f9accfac044c7ce)，对应 [Impact Sounds 许可](https://github.com/GeorgeQLe/assets-sfx-combat/blob/9662dc1bed3b06ae753045915f9accfac044c7ce/LICENSES/kenney-impact-sounds-license.txt) 和 [RPG Audio 许可](https://github.com/GeorgeQLe/assets-sfx-combat/blob/9662dc1bed3b06ae753045915f9accfac044c7ce/LICENSES/kenney-rpg-audio-license.txt)。

为减少网络请求，以下八段声音按表中顺序拼入 [sect-sounds.flac](sect-sounds.flac)。每段解码并转为 24 kHz 单声道，将各段峰值调至满幅的约 93%，尾部补静音到 36,000 个采样点（1.5 秒），合成后编码为 16 位 FLAC。播放时只截取对应的声音片段。

| 起点（秒） | 动作 | 素材包 | 文件名 |
| --- | --- | --- | --- |
| 0 | 按钮轻响 | Impact Sounds | impactWood_light_000.ogg |
| 1.5 | 藏经阁翻页 | RPG Audio | bookFlip1.ogg |
| 3 | 突破、胜利和试听 | Impact Sounds | impactBell_heavy_000.ogg |
| 4.5 | 炼器锤击 | Impact Sounds | impactMetal_heavy_001.ogg |
| 6 | 出剑 | RPG Audio | knifeSlice.ogg |
| 7.5 | 受击 | RPG Audio | chop.ogg |
| 9 | 奖励与花费 | RPG Audio | handleCoins.ogg |
| 10.5 | 炼丹与音量反馈 | Impact Sounds | impactGlass_light_001.ogg |
