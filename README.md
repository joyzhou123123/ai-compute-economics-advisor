# AI Sizing Tool

[中文版 · 人民币](https://joyzhou123123.github.io/ai-compute-economics-advisor/ai-sizing-tool.html?lang=zh) · [English · USD](https://joyzhou123123.github.io/ai-compute-economics-advisor/ai-sizing-tool.html?lang=en) · [打开多模型对比示例](https://joyzhou123123.github.io/ai-compute-economics-advisor/ai-sizing-tool.html?lang=zh&view=models&models=5,6,7)

客户已有设备，能跑哪些模型？如果把一部分云端调用转到本地，多久能收回设备投入？用客户的实际用量和整机报价，在同一张表里对比显存需求、云端费用和回本期。

<details>
<summary>English quick start</summary>

1. Choose a system and GPU, or select several models to compare their memory requirements. Each model is evaluated separately.
2. Select **Edit usage** and enter monthly API calls, average input and output tokens per call, the share handled locally and the comparison period.
3. Enter the system price and monthly maintenance cost. Enter `0` if maintenance is free. Compare net savings and payback against running the same model entirely in the cloud.

Select a unit price to check its source. The hosted tool uses a published snapshot. Run `python3 tools/sizing.py --en` locally to refresh prices and exchange rates directly. The default budget rate is 6.67 CNY per USD.

</details>

## 先看硬件是否合适

| 客户已经确定了什么 | 从哪里开始 | 重点看什么 |
| --- | --- | --- |
| 整机和 GPU | 硬件找模型 | 选好配置，查看满足显存要求的模型。每套配置只需填一次报价。 |
| 要用的模型 | 模型找硬件 | 勾选一个或多个模型，比较每款设备的显存余量。默认按机型系列排列，也可选「匹配优先」。 |
| 需要一份配置清单 | GPU 配置表 | 在 12 个机型、37 条配置中搜索，导出全部或筛选结果。 |

**建议最低配置**为 Intel U5/CU5 或 AMD Ryzen AI Max 300 Series。AI Fusion 1.0 至少需要 64 GB 系统内存，AI Fusion 2.0 至少需要 32 GB。

显存按上下文上限（128K 或 256K）、并发（1–4 路）和量化精度估算。多选时逐个判断模型能否单独运行。双卡合并显存需要部署方案支持分片，实际吞吐量需在目标设备上验证。

## 再算经济账

1. 点「调整用量」，把示例值换成客户的月调用量、单次平均输入和输出 Token、本地处理占比及测算周期。月调用量按实际 API 请求次数统计，一次用户操作可能触发多次请求。
2. 点击模型单价，确认计费渠道和价格来源。云费按实际用量估算，128K 或 256K 只表示上下文上限。
3. 填整机售价和月维护费，免维护费填 `0`。查看周期净节省和回本期，确认结果后可「打印客户版」。

**举个例子**，同一模型全部走云端每月花 2,000 元，改为本地处理 80%，整机售价 18,000 元，每月维护费 100 元。假设用量稳定，云费按转到本地的比例减少。

| 指标 | 计算 | 结果 |
| --- | --- | ---: |
| 每月节余 | 2,000 × 80% − 100 | 1,500 元 |
| 回本期 | 18,000 ÷ 1,500 | 12 个月 |
| 36 个月净节省 | 1,500 × 36 − 18,000 | 36,000 元 |

每月节余小于或等于零时，无法收回正的设备投入。每个模型都与该模型的全云方案比较，各行节省额不能相加。

## 价格与汇率怎么更新

中英文版使用同一组报价。默认预算汇率为 **1 USD = 6.67 CNY**，也可在「汇率与数据来源」中选择「跟随中间价」，查看来源及最近成功更新时间。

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

本仓库尚未指定开源许可证。
