# HSK Prep Platform

[English](#hsk-prep-platform) · [中文](#hsk-备考平台)

A Chinese-language HSK practice app built with Next.js, TypeScript and Supabase. The core learner flow starts with HSK 1. Browse levels, take a timed mock exam, then use the report and mistake book to review. Content availability varies by level. This is practice material, not an official exam or score.

## Run a local demo

Use Node.js 24, as in the [CI workflow](.github/workflows/ci.yml), and the pnpm version pinned in [package.json](package.json). From the repository root:

```bash
pnpm install --frozen-lockfile
WATCHPACK_POLLING=true pnpm --filter web exec next dev --webpack --hostname 127.0.0.1
```

These commands use a POSIX shell. The preview uses webpack with polling so it does not depend on a native filesystem watcher. Open `http://127.0.0.1:3000/` and follow the links to browse levels and practice. Without Supabase configuration, local development uses a seeded, in-memory repository. If you need to try sign-in, use the synthetic demo account and fixed demo password shown on the login page. Arbitrary passwords are not accepted. Do not enter real learner information or expose the demo server publicly. Demo progress can be lost when the process restarts.

## Project map

| Path | What to look for |
| --- | --- |
| [apps/web](apps/web/) | Learner and admin pages, scoring, reports, and API routes |
| [packages/shared](packages/shared/), [packages/db](packages/db/) and [packages/ui](packages/ui/) | Shared types and samples, demo and Supabase repositories, and UI components |
| [content/published](content/published/) and [content/imports](content/imports/) | Checked-in practice content and import examples |
| [services/parser](services/parser/) and [hsk-mvp](hsk-mvp/) | Parser contract and earlier content-processing and web experiments, not the root dev target |
| [infra/sql](infra/sql/) | Versioned Supabase schema, seed and migrations |
| [Product scope](docs/PRD_HSK_PREP_WEB_MVP.md), [architecture](docs/ARCHITECTURE_HSK_PREP_WEB_MVP.md), and [HSK format notes](docs/HSK_3.0_EXAM_SPEC.md) | MVP scope, design and exam reference notes |

## Check changes

Run `pnpm -r --if-present test`, `pnpm --filter web exec tsc --noEmit`, and `pnpm lint` with the frozen dependencies. `pnpm test` also runs the root regression checks. `pnpm build` checks the production bundle, not a configured Supabase or Stripe deployment. The database integration fixture described in the architecture document is separate and is intended only for a disposable database.

## Data, import and billing boundaries

- Production does not fall back to the demo repository. It needs the appropriate Supabase URL and keys, a server-only session secret, and the matching database migrations. Never expose the service role key in a browser bundle.
- `pnpm import:items` defaults to [the HSK 1 JSON seed](content/published/hsk1-seed.json), not the CSV. Without Supabase import configuration it still writes or overwrites `content/imports/last-import.preview.json`. With configuration it can write to the connected database. Use authorized practice content and a disposable backend for import checks.
- The pricing page describes Pro but does not sell it. The Stripe API and webhook have separate service and migration requirements. Demo access, mock tests and a successful build are not payment or production verification.

## HSK 备考平台

这是面向中文学习者的 HSK 练习工具。主流程从 HSK 1 开始，支持等级浏览、限时模考、报告与错题复习。各等级实际题量不同，练习报告不等于正式成绩。

- **无账号试用**。用 Node.js 24，按上面的两条命令安装并仅绑定回环地址。先浏览首页、等级和练习入口。若要试登录，使用上面的合成学员账号及固定演示密码。演示进度保存在内存里，重启可能丢失，不要录入真实学员资料或对外开放演示服务。
- **维护入口**。前后台与 API 在 [apps/web](apps/web/)，产品范围、数据流和迁移见上方项目地图。[SECURITY.md](SECURITY.md) 提供安全问题报告方式。
- **操作限制**。生产缺少必要配置时不会回退到演示。导入默认读 JSON，无 Supabase 要写预览文件，有配置可能写入真实数据库。价格页还未开放 Pro 购买，离线测试不验证真实付款或部署。

## About and license

Maintained by [Tony Sheng (@shengdabai)](https://github.com/shengdabai). Related projects include chinese-mission, LinguaLens and ChineseThinking.

MIT — see [LICENSE](LICENSE).
