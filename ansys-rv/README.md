# ANSYS 隨機振動分析：從零開始

五章有聲動畫課（繁體中文，技術名詞用英文）：原理 3 章＋ANSYS Workbench 操作 2 章。

## 在公司怎麼看（不需要開外部連結）

| 想看什麼 | 怎麼做 |
|---|---|
| **全部一次下載** | 下載 `ansys-random-vibration-all.zip` → 解壓縮。裡面有影片、離線互動版、PDF 講義 |
| **影片（MP4，字幕已燒進畫面）** | zip 裡的 `video/ch01.mp4`～`ch05.mp4`，任何播放器都能看；`.srt` 是外掛字幕檔 |
| **互動版（有配音、測驗）** | zip 或本資料夾的 `offline/` → 雙擊 `index.html`，或直接開 `ch01.html`～`ch05.html`。每個 HTML 都是單一檔案、內含聲音，不需要網路，用 Chrome 或 Edge |
| **圖文講義（可列印）** | `ANSYS-random-vibration-handout.pdf`：每段動畫的畫面＋旁白全文＋操作檢查表、PSD 輸入範本、公式、練習題解答 |
| **網頁版** | `web/`（GitHub Pages：/ansys-rv/web/） |

## 章節

1. 什麼是隨機振動：統計、RMS = 1σ、1σ/2σ/3σ 機率
2. PSD 功率頻譜密度：g²/Hz、Grms = √面積、dB/oct、轉折點表格
3. 原理：模態疊加：共振、Q = 1/(2ζ)、輸出 PSD = |H|² × 輸入、Miles 公式、有效質量
4. ANSYS 操作（一）：Workbench 連結、材料、網格、Fixed Support、1.5 倍頻率、Stress/Strain、有效質量比
5. ANSYS 操作（二）：阻尼、PSD G Acceleration、表格輸入、X/Y/Z、Scale Factor、讀結果、Response PSD、合理性檢查

ANSYS 畫面為依照 ANSYS 2024–2025 Mechanical 說明文件重繪的示意畫面，範例模型的結果數值為示意。
以 Papermorph（github.com/DozenTwelve/Papermorph）製作；配音為離線 Kokoro 中文語音。
