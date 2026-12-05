# 福田雨夜 · 交互式城市模拟器

这是本次发布的可编辑源码。将这个文件夹内的内容上传到 Git 仓库即可。建筑模型、纹理、音乐和课程立牌二维码均随源码保存。

## 本地漫游

安装 Python 3.9 或更新版本。在仓库根目录执行以下命令，然后在浏览器打开 `http://localhost:8080/`。

```sh
python3 -m http.server 8080 --directory web
```

`#skyline` 进入天际线，`#hospital` 查看儿童医院，`#welcome` 到达荣超大厦课程立牌。手机体感需要 HTTPS 或本机 localhost，并需要浏览器授予动作权限。

## 构建发布文件

安装 Node.js 18 或更新版本和 npm。在仓库根目录执行以下命令。构建工具版本与完整性摘要记录在 `package-lock.json` 中。

```sh
npm ci
python3 tools/build.py
```

上传 `dist/site/` 内的文件即可静态托管。单文件 `dist/offline.html` 可直接用浏览器打开。Windows 如果使用 Python 启动器，将上面的 `python3` 换为 `py -3`。再次构建时，可执行 `python3 tools/build.py --output dist-next` 将成品写入新目录。

## 工程内容

- `web/` 包含浏览器入口、Three.js、场景脚本、材质、模型和音频。构建依赖只在生成发布文件时使用。
- `tools/` 包含发布打包器和模型数据解码器。
- `licenses/` 保存素材署名与第三方许可证。背景音乐使用项目提供的《Rain on the Roof》录音。
- `release.sha256` 记录本次发布的所有静态文件摘要。备份已通过解压重建比对。其他平台使用不同的 Python 或 zlib 版本时，无损压缩结果的字节可能不同。
