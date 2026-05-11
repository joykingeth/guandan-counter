# 掼蛋记牌

手机优先的掼蛋大牌与级牌记牌工具。

## 手机安装

部署到 HTTPS 网站后，在 iPhone Safari 打开网址：

1. 点击分享按钮。
2. 选择“添加到主屏幕”。
3. 以后从主屏幕图标打开即可。

首次打开后，应用会缓存到手机里，断网也能继续使用。

## 部署方式

这是纯静态项目，不需要后端。把这些文件部署到任意静态托管即可：

- `index.html`
- `styles.css`
- `app.js`
- `manifest.webmanifest`
- `sw.js`
- `icon.svg`

可选平台：

- GitHub Pages
- Netlify
- Vercel
- Cloudflare Pages

## 本地预览

```sh
python3 -m http.server 4173
```

然后打开 `http://127.0.0.1:4173/`。
