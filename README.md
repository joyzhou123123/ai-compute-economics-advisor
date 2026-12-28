# AI Sizing Tool

[中文版 · 人民币](https://joyzhou123123.github.io/ai-compute-economics-advisor/ai-sizing-tool.html?lang=zh) · [English · USD](https://joyzhou123123.github.io/ai-compute-economics-advisor/ai-sizing-tool.html?lang=en) · [三机报价示例](https://joyzhou123123.github.io/ai-compute-economics-advisor/ai-sizing-tool.html?lang=zh&demo=1) · [打开多模型对比示例](https://joyzhou123123.github.io/ai-compute-economics-advisor/ai-sizing-tool.html?lang=zh&view=models&models=5,6,7)

**复核同一组测算结果**　[中文示例](https://joyzhou123123.github.io/ai-compute-economics-advisor/ai-sizing-tool.html?lang=zh&sample=1) · [English example](https://joyzhou123123.github.io/ai-compute-economics-advisor/ai-sizing-tool.html?lang=en&sample=1)

[版本记录](https://github.com/joyzhou123123/ai-compute-economics-advisor/releases) · [恢复已发布版本](#恢复已发布版本)

客户已有设备，能跑哪些模型？如果把一部分云端调用转到本地，多久能收回设备投入？用客户的实际用量和整机报价，在同一张表里对比显存需求、云端费用和回本期。

<details>
<summary>English quick start</summary>

1. **Quick estimate** checks all 22 models and starts with the largest that fits in GPU memory. **Full calculator** compares systems using available AI Fusion 2.0 profiles. Verify estimated memory, throughput and task quality on the target system.
2. Select **Edit usage** and enter monthly API calls, average input and output tokens per call, the share handled locally and the comparison period.
3. Enter the system price and monthly maintenance cost. Enter `0` if maintenance is free. Compare net savings and payback against running the same model entirely in the cloud.

Choose **API rates** to check the source or enter the customer's actual input, output and optional cached input rates. Confirm ambiguous model matches before using published prices. The rate applies to that model across systems. Printed reports include the rates. Reloading or starting a new estimate clears manually entered rates.

Use **New API rate** to compare multiple providers for a model. Enter the final contracted prices and select a plan to recalculate. **VRAM sources** lists the public estimates and the checkpoints that still need verification.

With a system selected, the largest fitting model appears first. Models without a memory estimate remain available under **Cloud rates**. Historical rates require explicit opt-in for scenario estimates.

Role estimates start with one active user, or one workflow for batch processing. Adjust the team size, task volume and token counts using customer data. The hosted tool uses a published snapshot. Run `python3 tools/sizing.py --en` locally to refresh prices and exchange rates directly. The default budget rate is 6.67 CNY per USD. Switch CNY and USD independently of the interface language. The example links load fixed sample values. They do not share your own entries.

</details>

## 快速测算

选整机和 GPU，填入售价和月维护费。快速测算按当前配置从全库 22 个模型里找出显存估算能容纳的最大模型，点击结果金额可核对费用明细。如需核对云端型号，先确认 API 单价或填客户价。

**v0.3.3 示例**按 1 人每天 378 次请求、每月 30 天、每次输入 67,892 和输出 528 Token 试算。整机 50,000 元，每月维护 130 元，本地处理 80%，示例输入和输出单价分别为每百万 Token 0.8 元和 2.7 元。

| 36 个月费用 | 人民币 |
| --- | ---: |
| 全部用云 | 22,754.97 |
| 整机 + 维护 + 剩余 20% 云费 | 59,230.99 |
| 本地方案多花 | 36,476.02 |

按以上用量和单价持续不变估算，回本需要 133.1 个月，已超出三年周期。切换到全部本地处理时，剩余云费为零。示例使用假设报价和显存推算，分享示例链接不会带上你自己填的报价。

## 完整测算

| 客户已经确定了什么 | 从哪里开始 | 重点看什么 |
| --- | --- | --- |
| 整机和 GPU | 硬件找模型 | 选好配置，查看显存可容纳的最大模型。点列表中的模型名可联动三张卡片。每套配置只需填一次报价。 |
| 要用的模型 | 模型找硬件 | 多选目标模型，按最低适配显存查看配置。在设备行内填报价，切换到「经济性」对比。 |
| 需要一份配置清单 | GPU 配置表 | 在 12 个机型、37 条配置中搜索，导出全部或筛选结果。 |

**建议最低配置**为 Intel U5/CU5 或 AMD Ryzen AI Max 300 Series。AI Fusion 2.0 至少需要 32 GB 系统内存。

显存按上下文上限（128K 或 256K）、并发（1–4 路）和量化精度估算。多选时逐个判断模型能否单独运行。双卡合并显存需要部署方案支持分片，实际吞吐量需在目标设备上验证。

完整测算使用已有 AI Fusion 2.0 规划参数的 3 个模型做硬件选型。快速测算还会列出可用公开参数推算的模型，标注「显存推算」。缺少参数、需确认上下文扩展或需视频实测的模型不能据此判断适配。上线前请实测显存峰值、延迟和吞吐。

## 再算经济账

1. 点「调整用量」，把示例值换成客户的月调用量、单次平均输入和输出 Token、本地处理占比及测算周期。月调用量按实际 API 请求次数统计，一次用户操作可能触发多次请求。
2. 点「API 价格」选择公开报价或输入客户实际单价。云费按实际用量估算，128K 或 256K 只表示上下文上限。
3. 填整机售价和月维护费，免维护费填 `0`。查看周期净节省和回本期，确认结果后可「打印客户版」。

两个入口共用每套硬件的报价。切换机型会保留已填金额，刷新或新建测算会清空。月回本门槛等于整机售价除以周期月数再加月维护费。打印对比前请替换示例报价和用量。

按岗位估算时，初次打开、切换岗位和恢复示例默认按 **1 人** 计算，批量文档按 1 条流程计算。人数与每人每日任务数可分别调整。岗位示例仅用于试算，建议用客户账单或日志校准。

编程智能体的典型和重度使用来自 [CodeRouter 团队样本](https://www.coderouter.io/claude-code-pricing)，典型使用取中位数 163 次/日，重度使用取第 75 百分位 378 次/日。轻度按典型的一半假设。重度按 20 个活跃日为 7,560 次/月，按 30 天为 11,340 次/月。[打开重度使用示例](https://joyzhou123123.github.io/ai-compute-economics-advisor/ai-sizing-tool.html?lang=zh&demo=heavy)，点「月回本差额」下的金额查看费用明细和回本需要的请求数。

**举个例子**，同一模型全部走云端每月花 2,000 元，改为本地处理 80%，整机售价 18,000 元，每月维护费 100 元。假设用量稳定，云费按转到本地的比例减少。

| 指标 | 计算 | 结果 |
| --- | --- | ---: |
| 每月节余 | 2,000 × 80% − 100 | 1,500 元 |
| 回本期 | 18,000 ÷ 1,500 | 12 个月 |
| 36 个月净节省 | 1,500 × 36 − 18,000 | 36,000 元 |

每月节余小于或等于零时，无法收回正的设备投入。每个模型都与该模型的全云方案比较，各行节省额不能相加。

自动推荐硬件时，按最低适配显存从低到高排列。选定一套硬件后，满足显存要求的模型优先，按参数量从大到小排列。缺少显存参数或需要视频实测的模型收在「未参与显存估算」中，仍可在「云价拆解」查看价格。

## 如何选用 API 价格

- 官方公开价和型号匹配的第三方参考价可直接试算。点渠道名称查看来源。遇到「型号待确认」，请核对 API 型号后再采用。
- Ornith 1.5 35B A3B 的 [Models.dev 历史参考价](https://models.dev/models/deepreinforce/ornith-1.5-35b-a3b/) 默认不参与经济性测算。选择「仅用历史价试算」可估算场景，报价时请使用客户实际价格。
- 多家供应商给同一模型报价时，点「新建 API 价」，选模型并填写供应商名称和折后单价。点「保存并应用」联动月费、回本期与打印明细。报价仅在当前页面有效。
- 客户有协议价时，选择「客户 API 价」，按账单填写币种、每千或每百万 Token 的输入和输出单价。缓存输入价留空按普通输入价计费，填 `0` 表示缓存命中免费。
- 客户价按模型独立保存，同一模型切换硬件时沿用。公开价格更新不会覆盖客户价。刷新或新建测算会清空客户价，打印明细会显示单价。

## 价格与汇率怎么更新

中英文版使用同一组报价，均可单独切换人民币和美元。默认预算汇率为 **1 USD = 6.67 CNY**，也可在「汇率与数据来源」中选择「跟随中间价」，查看来源及最近成功更新时间。

| 使用方式 | 如何更新 |
| --- | --- |
| 网页版 | 点「检查价格快照」，读取仓库最近发布的[价格和汇率数据](public/sizing-data.json)。 |
| 本地联网版 | 在仓库根目录运行 `python3 tools/sizing.py`，或在 macOS 上双击 `AI Sizing Tool.command`。点「更新云价和汇率」直接查询公开渠道，失败时保留上次成功值。需 Python 3.8+ 和 curl。 |
| 离线版 | 直接打开 [public/ai-sizing-tool.html](public/ai-sizing-tool.html)。需要更新时，从本地联网版下载离线数据包，再在离线版导入 JSON。 |

## 导出与二次开发

在「GPU 配置表」选择 CSV 或 JSON，点击「导出」。CSV 可用 Excel 打开。JSON 用 `id` 关联配置，排序变化时 ID 保持不变。`available_gpu_memory_gb` 表示整机可用显存，双卡的带宽、峰值算力和功耗按单卡列出。缺失的数值为 `null`。导出不含销售报价。

<details>
<summary>开发、测试与发布</summary>

[AI Compute Economics Advisor](https://joyzhou123123.github.io/ai-compute-economics-advisor/) 提供云端、本地和混合部署的场景对比。该应用和 AI Sizing Tool 共用仓库，分别使用 [app/catalog.ts](app/catalog.ts) 和 [public/sizing-data.json](public/sizing-data.json) 中的报价数据。

使用 Node.js 22.13 或更高版本，在仓库根目录运行以下命令。

```bash
npm ci
npm run dev
```

- `npm test` 构建应用并运行自动化测试。
- `npm run build:pages` 生成 GitHub Pages 静态站点。
- `python3 tools/sizing.py --init` 更新 AI Sizing Tool 的公开价格和汇率快照。检查各渠道的更新状态及文件差异，再提交 `public/sizing-data.json`。推送到 `main` 后，[部署流程](.github/workflows/deploy-pages.yml)会自动发布。

</details>

## 恢复已发布版本

1. 打开 [Deploy GitHub Pages](https://github.com/joyzhou123123/ai-compute-economics-advisor/actions/workflows/deploy-pages.yml)，点 **Run workflow**，分支保持 `main`。
2. 填写[历史版本号](https://github.com/joyzhou123123/ai-compute-economics-advisor/releases)，例如 `v0.3.2`。默认勾选「仅验证构建」，先检查该版本能否成功构建。
3. 验证通过后，用同一版本号再运行一次，取消勾选「仅验证构建」。发布成功后访问原来的中英文链接，刷新页面核对结果。

恢复会将整个 Pages 站点及公开价格快照切换到指定版本，保留 `main` 的提交历史。要切回新版，按同样步骤选择新版标签。下次推送到 `main` 时会自动发布该分支的最新内容。浏览器中临时输入的报价不在版本存档内。

### 发布新版本

每次发布先同步更新 `package.json`、`package-lock.json` 和工具页标题旁的版本号，运行 `npm test` 与 `npm run build:pages` 并提交。执行以下命令让版本标签和代码一同推送，再到 GitHub Releases 填写更新说明。已发布的标签始终指向原提交。

```bash
version="v$(node -p 'require("./package.json").version')"
git tag -a "$version" -m "AI Sizing Tool $version" &&
git push --atomic origin HEAD:main "refs/tags/$version"
```

本仓库尚未指定开源许可证。
