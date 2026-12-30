# AI Sizing Tool v0.4.0

[打开中文计算器](https://joyzhou123123.github.io/ai-compute-economics-advisor/ai-sizing-tool.html?lang=zh&currency=CNY) · [English / USD](https://joyzhou123123.github.io/ai-compute-economics-advisor/ai-sizing-tool.html?lang=en&currency=USD) · [离线版和计算规则](https://github.com/joyzhou123123/ai-compute-economics-advisor/releases/tag/v0.4.0)

比较 7×24 生产任务在全云和本地加云端两种部署方式下的成本。工具收录 37 种设备配置、24 款模型。整机售价和月维护费留空，输入客户报价后才显示预计回本期。

## 快速测算

1. 选择设备、生产任务和规模。单 48GB、双 48GB、双 72GB 和 128GB UMA 可直接切换。128GB UMA 的 GPU 可用内存按 96GB 计算。
2. 选择测算模型。自动匹配会检查模型的上下文上限、输出限制和显存需求。手动选定模型可用于同型号比较。超出限制或缺少数据时，查看该行的原因。
3. 核对每月调用量、云端单价及整机每小时完成量。有同负载实测数据时填入「实测完成量」，以实测值替代性能推算。
4. 填写购置价和每月维护费。电费等新增支出可计入维护费，确认为零时填 0。结果卡同时列出承接目标业务量和在测算期内回本所需的每小时完成量。

## 用量和成本

- 每 8 小时样本按每天 3 个时段、每月 30 天折算。按整天统计的实例只乘运行天数。客户手填的月调用量直接使用。
- AI Coding 连续开发 P90 使用每 8 小时 1,081 次的样本，单账号每月 97,290 次。默认本地目标为 80%，即 77,832 次。P90 对应样本时段调用频次，不能作为任意客户或机器的实测值。
- 两种测算的云端输入缓存命中率默认 70%。命中价缺失时按普通输入价计费，填 0 表示命中免费。完整测算支持输入客户实际月账单，账单优先，按本地承接比例折算可替代的云费。
- 本地前缀复用影响处理速度，默认重读全部输入。完整测算可另选复用假设。上下文上限用于校验容量，云端按请求的输入、输出及适用价格计费。
- 默认按持续排队估算，双卡各运行一份模型时按会话分配任务。单路串行、时序回放和双卡分片要分别核对。在「200B 级测算」中填写对应大模型的整机实测完成量。

```text
本地月承接量 = min(向下取整(月需求 × 本地目标比例), 整机月处理能力)
剩余月云费 = 全云月费 − 已迁移请求对应的云费
每月净省 = 全云月费 − 剩余月云费 − 月维护费
预计回本月数 = 整机售价 ÷ 每月净省（净省为正时）
周期净节省 = 测算月数 × 每月净省 − 整机售价
```

整机月处理能力优先采用同负载实测值，其次使用适用的性能推算。两者都缺失时显示「待实测」。本地能装入模型与能按时完成业务需要分别核验。双 72GB 推算参考[单卡长上下文测试](https://aik8s.run/ai-k8s/practices/qwen4-35b-a3b-pro5000-day0/)，128GB UMA 推算参考[不同内存配置的 PRO 495 测试](https://gufo.blog/benchmarks/qwen4-35b-a3b)。两组数据均需用客户实际任务验证。

## 计算规则与价格

[查看规则 Markdown](public/AI-Sizing-Tool-7x24-计算规则.md) · [下载可编辑规则](https://github.com/joyzhou123123/ai-compute-economics-advisor/releases/download/v0.4.0/AI-Sizing-Tool-7x24-rules.md)

通过「计算规则」导出和导入 Markdown。保留行名和单位，修改通用参数、生产负载、API 单价或第 4 节支持的参数与公式。后两节供核算参考。规则文件不含整机售价。

优先使用同型号官方 API 价，缺少官方价时参考 OpenRouter。缺少可用报价或超出计费范围时，可为该模型单独填写客户单价。中英文和币种可独立切换。

<details>
<summary>English quick start</summary>

Select the hardware, workload and model. Enter the purchase price and monthly operating costs in the selected currency. The tool caps local calls at the lower of the migration target and system capacity. It charges the remaining calls to the cloud. Enter measured calls per hour to replace a throughput estimate. Use Full calculator for actual invoices and local prefix reuse.

</details>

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
