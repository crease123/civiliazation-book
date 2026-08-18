# GitHub Pages部署

本项目使用GitHub Actions自动构建和发布网页。

## 首次设置

1. 创建一个GitHub仓库，并将本目录作为仓库根目录。
2. 将默认分支命名为`main`。
3. 推送代码后，打开仓库的Settings → Pages。
4. 在Build and deployment中选择GitHub Actions。
5. 等待Actions完成，网站会生成公网地址。

## 后续更新

修改Markdown正文后提交并推送到`main`：

```bash
npm run build:book
git add .
git commit -m "更新书稿"
git push
```

GitHub Actions会重新生成网页并发布。
