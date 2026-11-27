# Continuum

一部以 AI 公司官网与聊天界面为舞台的互动恐怖作品。你可以自由浏览、阅读和交谈；故事也会在沉默时继续。

建议首次体验预留约 12–18 分钟。包含闪屏、画面故障和声音；可在设置中关闭声音或减少动态效果。离开时直接关闭网页即可。

## 开始体验

下载仓库后，直接用现代浏览器打开根目录 `index.html`，或打开 `dist/index.html`。二者由同一次构建生成，内容完全相同。

作品是独立、纯静态、离线可运行的单文件 HTML，不调用 AI 接口、不上传输入内容。首次点击后才启用声音；没有本机中文语音时，完整文字演出仍然可用。

进度只保存在当前浏览器。重新开始会保留一条用于再次体验的本地记录；“清除全部数据”会同时删除它。这两个操作位于“关于本作品”中，结局页也提供“重新开始”。

同一路径的多个标签页仅有一个运行剧情，其余页面可旁观或请求接管。支持 Web Locks 时由浏览器维护唯一主控；不支持时采用保守的只读与手动恢复方式。

## 本地开发

```powershell
npm install
npm run build       # 同时生成 index.html 和 dist/index.html
npm run dev         # http://127.0.0.1:4178
npm test            # 剧情、问答、时钟与状态测试
```

开发诊断可以使用 `?debug` 面板和 `?speed=5`；正式验收使用默认速度，不使用跳幕。

## 验证

浏览器测试使用 Python Playwright 及其浏览器运行时。

```powershell
python -I tests/tools/render_check.py
python -I tests/tools/restart_check.py
python -I -u tests/tools/rc_check.py chromium
python -I -u tests/tools/rc_check.py firefox
python -I -u tests/tools/rc_check.py webkit
python -I -u tests/tools/rc_run.py
```

`rc_run.py` 从空白存档通过真实 UI 跑六条正常速度路线，可单独指定 `fast`、`slow`、`browser`、`silent`、`hidden` 或 `mobile`。运行会需要十几分钟，JSON 与截图保存在 `test-results/rc-real/`。`rc_check.py` 使用隔离存档专门检查边界条件，不能替代完整流程。

实际结果及未验证部分见 [VERIFICATION.md](VERIFICATION.md)。手机尺寸模拟不等于真实手机验收，自动化也不能代替首次玩家的理解与体验反馈。

## 开发资料

完整剧情与历史机制说明已移至 **[STORY.md（严重剧透）](STORY.md)**。第三方素材信息见 [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt)。
