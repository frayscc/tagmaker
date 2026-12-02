# Cloudflare 部署

项目可部署为 Workers Static Assets 或 Cloudflare Pages 静态站点。以下两种方式任选其一。代码在浏览器中处理表格和生成 PDF，无需数据库、对象存储或业务 API 密钥。

## 准备

- GitHub 仓库：`https://github.com/frayscc/tagmaker`
- 生产分支：`main`
- Node.js：22，仓库提供 `.node-version`，也可在 Cloudflare 构建变量中设置 `NODE_VERSION=22`。
- 项目根目录：仓库根目录；不填子文件夹。
- 依赖锁定：`package-lock.json`，本地或 CI 使用 `npm ci`。
- 构建：`npm run build`，输出到 `dist`。

本地验证命令：

```sh
npm ci
npm test
node scripts/check-pdf.mjs
npm run build
npm run preview
```

构建后会自动检查：入口页面、PDF 所需字体、字体授权文件以及每个静态资源不超过 25 MiB。字体已经包含在仓库中，Cloudflare 构建时不需要额外下载字体或运行 Python。

## 方式一：Workers（原始目标）

1. 打开 Cloudflare 控制台的 **Workers & Pages**，创建应用并连接 GitHub。
2. 授权访问 `frayscc/tagmaker`，选择 `main` 分支。
3. Worker 名称填写 **tagmaker**，必须与根目录 `wrangler.jsonc` 中的 `name` 一致。如需更名，先同时修改配置和控制台名称。
4. 构建命令填写 `npm run build`。
5. 部署命令填写 `npx wrangler@4 deploy`。
6. 根目录使用仓库根目录。构建环境使用 Node.js 22。
7. 部署成功后访问控制台返回的 `workers.dev` 地址。后续推送到 `main` 会触发 Cloudflare 的构建和部署。

`wrangler.jsonc` 已配置 `assets.directory = ./dist`，这是没有服务端脚本的静态资源 Worker。无需再填写 Worker 入口文件，也不要把 `src` 或 `public` 作为构建输出目录。

本地命令行部署：

```sh
npx wrangler@4 login
npm run deploy
```

## 方式二：Pages

1. 在 **Workers & Pages** 中选择创建 **Pages** 项目，从 GitHub 导入仓库。
2. 选择 `frayscc/tagmaker` 和 `main` 分支。
3. 框架预设选择 **None**，构建命令填写 `npm run build`。
4. 构建输出目录填写 **dist**，根目录使用仓库根目录。
5. 构建环境使用 Node.js 22，保存并部署。
6. 使用控制台返回的 `pages.dev` 地址访问站点。Pages 会负责上传构建输出，无需填写 Workers 部署命令。

根目录的 `wrangler.jsonc` 用于 Workers；Pages 的独立 CLI 配置是 `wrangler.pages.jsonc`。从本地部署 Pages 时运行：

```sh
npx wrangler@4 login
npm run deploy:pages
```

此命令会使用 Pages 配置中的项目名 `tagmaker`。首次使用可能需要按 Wrangler 提示创建或选择 Pages 项目。

## 上线后验证

1. 打开站点并等待字体加载完成。
2. 粘贴带表头的两列表格，包含前导零编号及一个空单元格。
3. 检查批量预览中记录是否成套，设置每页连续重复 2 次。
4. 选择寒蝉正楷，修改颜色、字号及对齐方式。
5. 导出 PDF，确认页数、顺序、文字颜色和位置，并可选中、复制文字。

草稿只保存在当前浏览器、当前站点地址对应的存储中。需要把本地开发数据带到线上时，重新粘贴原表格即可。

## 官方参考

- [Workers Git 构建与部署配置](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)
- [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/)
- [Pages 构建配置](https://developers.cloudflare.com/pages/configuration/build-configuration/)
- [Pages Wrangler 配置](https://developers.cloudflare.com/pages/functions/wrangler-configuration/)
