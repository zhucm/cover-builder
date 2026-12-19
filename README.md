# Cover Builder

Cover Builder 是一个微信公众号封面生成器。编辑一套标题、配色和素材，即可同时预览 8 种布局，并导出 1175 × 500 px（2.35∶1）的封面。 [打开在线工具](https://yotooapp.com/cover-builder/)
<img width="3841" height="1866" alt="image" src="https://github.com/user-attachments/assets/7445a02f-14eb-48ae-9f6c-eb4246944975" />

## 使用方法

1. 输入主标题和副标题，设置字体、字号和配色。可以为照片模板上传背景图，也可以显示自定义 Logo 和作者名称。
2. 添加图片素材。在封面上拖动标题或图片时，元素边缘可自动吸附对齐。选中图片后可缩放、旋转和调整透明度，也可以同步不同布局中的图片缩放与旋转。上传的 SVG 支持替换可识别的颜色。
3. 对比 8 种布局。左图右文、上图下文、左文右图各有浅色和深色版本，照片封面提供标准标题和主副标题等大两个版本。拖动方形预览可以查看不同的转发卡片取景。
4. 点击单张封面的下载按钮导出 PNG，或点击「打包下载」获取包含全部 8 张封面的 `wechat-covers.zip`。

## 本地运行

在已安装 Node.js 和 npm 的环境中，从项目根目录执行以下命令，并打开 Vite 输出的本地地址。

```sh
npm ci
npm run dev
```

## 构建与验证

```sh
npm run build
npm run preview
```

打开预览地址，确认标题和素材编辑会更新封面，验证拖动、吸附对齐和方形取景，再检查单张 PNG 的尺寸以及 ZIP 中是否包含 8 张 PNG。

## 项目结构

项目使用 Vite 和 React，封面通过 Canvas 绘制，ZIP 文件由 `fflate` 生成。

| 路径 | 用途 |
| --- | --- |
| `src/main.jsx` | 编辑界面、封面预览和交互 |
| `src/cover.js` | 布局定义、Canvas 绘制、吸附对齐和导出 |
| `src/styles.css` | 页面样式 |
| `public/` | 随应用提供的静态图片 |
| `logo.png` | 默认 Logo |
| `req.md`、`设计页面样式.png`、`8种布局样式.png` | 原始需求和设计参考 |

## 部署

Vite 使用相对资源路径。构建后，将 `dist/` 中的文件直接放入站点的 `cover-builder/` 目录，通过末尾带斜杠的地址访问。 [生产地址](https://yotooapp.com/cover-builder/)
