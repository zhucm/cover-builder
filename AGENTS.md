# Cover Builder

- `src/` 存放 Vite + React 应用源文件，文件名使用英文。
- `public/` 存放随应用提供的静态图片，文件名使用英文。
- 根目录保留需求、设计参考及用户提供的 `logo.png`。
- 临时验证文件放系统临时目录，`dist/` 和 `node_modules/` 为可重建目录。
- 修改后执行 `npm run build`，并通过 Vite 预览验证编辑、拖动和导出流程。
- 生产站点挂载在 `https://yotooapp.com/cover-builder/`。Vite 使用相对资源路径，部署时将 `dist/` 内的文件直接放入站点的 `cover-builder/` 目录，并通过末尾带斜杠的地址打开页面。
