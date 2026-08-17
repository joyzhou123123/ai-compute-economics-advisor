"use client";

import { useEffect, useMemo, useState, type DragEvent } from "react";
import Link from "next/link";
import styles from "./maintenance.module.css";

export const dynamic = "force-static";

const isGitHubPages = process.env.NEXT_PUBLIC_GITHUB_PAGES === "true";
const homeHref = isGitHubPages ? "./" : "/";

type Language = "en" | "zh";
type Severity = "error" | "warning";

const collectionDefinitions = [
  {
    key: "models",
    code: "01",
    en: "Models",
    zh: "模型",
    fields: "id · provider · parameters · context · quantizations · sourceIds",
  },
  {
    key: "gpus",
    code: "02",
    en: "GPUs",
    zh: "GPU",
    fields: "id · vendor · architecture · memory · bandwidth · power · sourceIds",
  },
  {
    key: "products",
    code: "03",
    en: "Products",
    zh: "整机产品",
    fields: "id · SKU · gpuId · device count · system memory · CAPEX · sourceIds",
  },
  {
    key: "benchmarks",
    code: "04",
    en: "Benchmarks",
    zh: "实测数据",
    fields: "modelId · productId · runtime · context · prefill · decode · TTFT",
  },
  {
    key: "cloudPricing",
    code: "05",
    en: "Cloud pricing",
    zh: "云端价格",
    fields: "provider · modelId · region · input · cached input · output · validity",
  },
  {
    key: "sources",
    code: "06",
    en: "Sources",
    zh: "来源",
    fields: "id · provider · title · URL · last verified · confidence",
  },
  {
    key: "scenarioPresets",
    code: "07",
    en: "Scenario presets",
    zh: "场景预设",
    fields: "workload basis · sliders · characteristics · advanced assumptions",
  },
] as const;

type CollectionKey = (typeof collectionDefinitions)[number]["key"];

type ValidationIssue = {
  severity: Severity;
  path: string;
  en: string;
  zh: string;
};

type ValidationResult = {
  issues: ValidationIssue[];
  counts: Record<CollectionKey, number>;
  totalRecords: number;
};

const emptyCounts = Object.fromEntries(collectionDefinitions.map(({ key }) => [key, 0])) as Record<CollectionKey, number>;

const copy = {
  en: {
    eyebrow: "PRIVATE CATALOG WORKSPACE",
    title: "Keep the advisor complete without cluttering the calculator.",
    intro: "Upload a structured catalog file, check it on this device, then hand a clean change set to the person responsible for publishing.",
    back: "Back to calculator",
    privateLabel: "Local validation only",
    privateNote: "Your file is read in this browser. It is not uploaded or published.",
    language: "Language",
    workflow: "Controlled publishing workflow",
    workflowHint: "This page completes the first two steps. Review and publication remain deliberate approvals.",
    uploadStep: "Upload",
    uploadStepNote: "Select a catalog JSON file.",
    validateStep: "Validate",
    validateStepNote: "Check structure, references, evidence and dates.",
    reviewStep: "Review differences",
    reviewStepNote: "Compare additions, changes and retirements.",
    publishStep: "Approve & publish",
    publishStepNote: "Create a versioned release with rollback.",
    available: "Available now",
    later: "Publishing service required",
    uploadTitle: "Upload a catalog",
    uploadHint: "Start from the template so every data category and required field is present.",
    drop: "Drop catalog JSON here",
    browse: "or choose a file",
    fileLimit: "JSON only · up to 10 MB",
    download: "Download import template",
    noPublish: "Validation never changes the live advisor.",
    selectedFile: "Selected file",
    replace: "Choose another file",
    readError: "This file could not be read. Please use a valid UTF-8 JSON file.",
    tooLarge: "The file is larger than 10 MB. Split it into a smaller catalog release.",
    report: "Validation report",
    waiting: "Waiting for a catalog file",
    waitingBody: "Upload the completed template to see record counts and specific items that need attention.",
    passed: "Ready for difference review",
    passedBody: "No blocking issue was found. A publisher must still review differences and approve a versioned release.",
    warnings: "Review warnings before continuing",
    warningsBody: "The structure passed, but one or more dates or optional data points need attention.",
    blocked: "Changes required before review",
    blockedBody: "Fix the blocking items in the source file, then upload it again.",
    errorsLabel: "blocking",
    warningsLabel: "warnings",
    records: "records",
    path: "Location",
    noIssues: "No validation issues",
    noIssuesBody: "The file contains all seven collections and passes the current safety checks.",
    catalogMap: "What belongs in the catalog",
    catalogMapHint: "Keep measured facts, official specifications and estimates distinguishable. Missing data stays missing; it is never replaced with zero.",
    fields: "Key fields",
    guardrails: "Checks included in this page",
    guardrailsList: [
      "All seven required collections are arrays",
      "Record IDs are present and unique within each collection",
      "Not-provided CAPEX is null, never zero",
      "Products reference an existing GPU; benchmarks reference an existing model and product",
      "Official records include valid source IDs",
      "Expired cloud prices are flagged for review",
    ],
    nextTitle: "What happens after validation?",
    nextBody: "The future publishing service will compare this file with the current catalog, show every added, changed or retired record, and require an explicit approval. Only then will it switch the calculator to a new catalog version.",
    approvalDisabled: "Approve & publish is intentionally unavailable here",
    approvalNote: "No publishing connection is configured. This prevents an uploaded file from changing customer-facing results by accident.",
    clear: "Clear local file",
    footer: "AI Compute Economics Advisor · Independent catalog maintenance",
  },
  zh: {
    eyebrow: "内部目录维护空间",
    title: "让目录保持完整，同时不打扰计算页面。",
    intro: "上传结构化目录文件，在当前设备上完成校验，再把干净的变更交给有发布权限的人审阅。",
    back: "返回计算器",
    privateLabel: "仅在本地校验",
    privateNote: "文件只在当前浏览器中读取，不会上传，也不会自动发布。",
    language: "语言",
    workflow: "受控发布流程",
    workflowHint: "本页面完成前两步；差异审阅和正式发布仍需明确批准。",
    uploadStep: "上传",
    uploadStepNote: "选择目录 JSON 文件。",
    validateStep: "校验",
    validateStepNote: "检查结构、关联、证据与有效期。",
    reviewStep: "审阅差异",
    reviewStepNote: "确认新增、修改和下线项目。",
    publishStep: "批准并发布",
    publishStepNote: "生成可回滚的目录版本。",
    available: "当前可用",
    later: "需要后续发布服务",
    uploadTitle: "上传目录",
    uploadHint: "建议从模板开始填写，避免遗漏数据分类和必填字段。",
    drop: "将目录 JSON 拖到这里",
    browse: "或选择文件",
    fileLimit: "仅支持 JSON · 最大 10 MB",
    download: "下载导入模板",
    noPublish: "校验不会修改线上计算器。",
    selectedFile: "已选择文件",
    replace: "重新选择文件",
    readError: "无法读取此文件，请使用有效的 UTF-8 JSON 文件。",
    tooLarge: "文件超过 10 MB，请拆分为更小的目录版本。",
    report: "校验报告",
    waiting: "等待上传目录文件",
    waitingBody: "上传填写好的模板后，这里会显示记录数量和需要处理的具体问题。",
    passed: "可以进入差异审阅",
    passedBody: "没有发现阻塞问题；仍需由发布负责人审阅差异并批准正式版本。",
    warnings: "继续前请检查提醒",
    warningsBody: "目录结构已通过，但部分日期或可选数据仍需确认。",
    blocked: "需要修正后再审阅",
    blockedBody: "请在源文件中修正阻塞问题，然后重新上传。",
    errorsLabel: "项阻塞",
    warningsLabel: "项提醒",
    records: "条记录",
    path: "位置",
    noIssues: "未发现校验问题",
    noIssuesBody: "文件包含全部七类数组，并通过当前安全检查。",
    catalogMap: "目录中应包含什么",
    catalogMapHint: "实测、官方规格和估算必须保持可区分；缺失数据继续保持缺失，绝不以 0 替代。",
    fields: "关键字段",
    guardrails: "本页面已包含的检查",
    guardrailsList: [
      "七类必需数据均为数组",
      "每条记录都有 ID，且同类 ID 不重复",
      "未提供的 CAPEX 必须为空，不能填 0",
      "产品必须引用已有 GPU，Benchmark 必须引用已有模型和产品",
      "Official 记录必须关联有效 Source ID",
      "已过期的云端价格会被标记提醒",
    ],
    nextTitle: "校验完成后会发生什么？",
    nextBody: "后续发布服务会将该文件与当前目录比较，逐项展示新增、修改和下线记录，并要求明确批准。只有完成批准后，计算器才会切换到新的目录版本。",
    approvalDisabled: "本页面有意不开放“批准并发布”",
    approvalNote: "目前没有连接发布服务，避免上传文件意外改变面向客户的计算结果。",
    clear: "清除本地文件",
    footer: "AI Compute Economics Advisor · 独立目录维护",
  },
} as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function issue(severity: Severity, path: string, en: string, zh: string): ValidationIssue {
  return { severity, path, en, zh };
}

function validateCatalog(value: unknown): ValidationResult {
  const issues: ValidationIssue[] = [];
  const counts = { ...emptyCounts };

  if (!isRecord(value)) {
    return {
      issues: [issue("error", "$", "The file must contain one JSON object.", "文件最外层必须是一个 JSON 对象。")],
      counts,
      totalRecords: 0,
    };
  }

  const collections = {} as Record<CollectionKey, Record<string, unknown>[]>;

  for (const definition of collectionDefinitions) {
    const candidate = value[definition.key];
    if (!Array.isArray(candidate)) {
      issues.push(issue(
        "error",
        definition.key,
        `“${definition.key}” is required and must be an array.`,
        `必须提供“${definition.key}”，并且其格式必须是数组。`,
      ));
      collections[definition.key] = [];
      continue;
    }

    counts[definition.key] = candidate.length;
    collections[definition.key] = candidate.filter(isRecord);
    if (collections[definition.key].length !== candidate.length) {
      issues.push(issue(
        "error",
        definition.key,
        "Every item in this collection must be a JSON object.",
        "该分类中的每一项都必须是 JSON 对象。",
      ));
    }

    const seen = new Set<string>();
    candidate.forEach((record, index) => {
      if (!isRecord(record)) return;
      const id = record.id;
      if (typeof id !== "string" || !id.trim()) {
        issues.push(issue(
          "error",
          `${definition.key}[${index}].id`,
          "A non-empty record ID is required.",
          "每条记录都必须提供非空 ID。",
        ));
        return;
      }
      if (seen.has(id)) {
        issues.push(issue(
          "error",
          `${definition.key}[${index}].id`,
          `Duplicate ID “${id}” in ${definition.key}.`,
          `“${definition.key}”中存在重复 ID“${id}”。`,
        ));
      }
      seen.add(id);
    });
  }

  const sourceIds = new Set(collections.sources.map((record) => record.id).filter((id): id is string => typeof id === "string"));
  const modelIds = new Set(collections.models.map((record) => record.id).filter((id): id is string => typeof id === "string"));
  const gpuIds = new Set(collections.gpus.map((record) => record.id).filter((id): id is string => typeof id === "string"));
  const productIds = new Set(collections.products.map((record) => record.id).filter((id): id is string => typeof id === "string"));

  for (const definition of collectionDefinitions) {
    if (definition.key === "sources") continue;
    collections[definition.key].forEach((record, index) => {
      const path = `${definition.key}[${index}]`;
      const recordSourceIds = record.sourceIds;
      if (record.confidence === "Official" && (!Array.isArray(recordSourceIds) || recordSourceIds.length === 0)) {
        issues.push(issue(
          "error",
          `${path}.sourceIds`,
          "An Official record must include at least one source ID.",
          "标记为 Official 的记录必须至少关联一个 Source ID。",
        ));
      }
      if (Array.isArray(recordSourceIds)) {
        recordSourceIds.forEach((sourceId, sourceIndex) => {
          if (typeof sourceId !== "string" || !sourceIds.has(sourceId)) {
            issues.push(issue(
              "error",
              `${path}.sourceIds[${sourceIndex}]`,
              `Source ID “${String(sourceId)}” does not exist in sources.`,
              `Source ID“${String(sourceId)}”在 sources 中不存在。`,
            ));
          }
        });
      }
    });
  }

  collections.products.forEach((record, index) => {
    if (typeof record.gpuId !== "string" || !gpuIds.has(record.gpuId)) {
      issues.push(issue(
        "error",
        `products[${index}].gpuId`,
        `Product GPU “${String(record.gpuId)}” does not exist in gpus.`,
        `产品引用的 GPU“${String(record.gpuId)}”在 gpus 中不存在。`,
      ));
    }
    if (!isRecord(record.capex)) {
      issues.push(issue(
        "error",
        `products[${index}].capex`,
        "Every product needs a CAPEX state, even when the price is not provided.",
        "每个产品都必须提供 CAPEX 状态，即使价格尚未提供。",
      ));
      return;
    }
    const state = record.capex.state;
    const amount = record.capex.amount;
    if (amount === 0) {
      issues.push(issue(
        "error",
        `products[${index}].capex.amount`,
        "CAPEX must not use 0 to represent a missing price. Use null with state “not_provided”.",
        "CAPEX 不能用 0 表示价格缺失；请使用 null，并将 state 设为“not_provided”。",
      ));
    } else if (state === "not_provided" && amount !== null) {
      issues.push(issue(
        "error",
        `products[${index}].capex.amount`,
        "CAPEX marked “not_provided” must have a null amount.",
        "CAPEX 标记为“not_provided”时，amount 必须为空。",
      ));
    } else if (state === "provided" && (typeof amount !== "number" || amount <= 0)) {
      issues.push(issue(
        "error",
        `products[${index}].capex.amount`,
        "CAPEX marked “provided” must contain a positive amount.",
        "CAPEX 标记为“provided”时，amount 必须是正数。",
      ));
    }
    if (Number(record.gpuCount) > 1 && record.supportsModelSharding !== true && typeof record.pooledGpuMemoryGiB === "number") {
      issues.push(issue(
        "error",
        `products[${index}].pooledGpuMemoryGiB`,
        "Do not pool multi-GPU memory until model sharding is explicitly validated.",
        "在模型分片得到明确验证前，不得合并计算多 GPU 显存。",
      ));
    }
  });

  collections.sources.forEach((record, index) => {
    (["provider", "title", "type", "url", "lastVerified", "confidence"] as const).forEach((field) => {
      if (typeof record[field] !== "string" || !record[field].trim()) {
        issues.push(issue(
          "error",
          `sources[${index}].${field}`,
          `Source field “${field}” is required.`,
          `Source 必须填写“${field}”字段。`,
        ));
      }
    });
  });

  collections.benchmarks.forEach((record, index) => {
    if (typeof record.modelId !== "string" || !modelIds.has(record.modelId)) {
      issues.push(issue(
        "error",
        `benchmarks[${index}].modelId`,
        `Benchmark model “${String(record.modelId)}” does not exist in models.`,
        `Benchmark 引用的模型“${String(record.modelId)}”在 models 中不存在。`,
      ));
    }
    if (typeof record.productId !== "string" || !productIds.has(record.productId)) {
      issues.push(issue(
        "error",
        `benchmarks[${index}].productId`,
        `Benchmark product “${String(record.productId)}” does not exist in products.`,
        `Benchmark 引用的产品“${String(record.productId)}”在 products 中不存在。`,
      ));
    }
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  collections.cloudPricing.forEach((record, index) => {
    if (typeof record.validThrough !== "string" || !record.validThrough) return;
    const expiryText = record.validThrough.includes("T") ? record.validThrough : `${record.validThrough}T23:59:59Z`;
    const expiry = new Date(expiryText);
    if (!Number.isNaN(expiry.getTime()) && expiry < today) {
      issues.push(issue(
        "warning",
        `cloudPricing[${index}].validThrough`,
        `Cloud price “${String(record.id)}” expired on ${record.validThrough}; review it before publication.`,
        `云端价格“${String(record.id)}”已于 ${record.validThrough} 到期，发布前需要复核。`,
      ));
    }
  });

  const totalRecords = collectionDefinitions.reduce((total, definition) => total + counts[definition.key], 0);
  return { issues, counts, totalRecords };
}

export default function MaintenancePage() {
  const [language, setLanguage] = useState<Language>("zh");
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState<ValidationResult | null>(null);
  const [fileError, setFileError] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const t = copy[language];

  useEffect(() => {
    document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
  }, [language]);

  const totals = useMemo(() => {
    const errors = result?.issues.filter((item) => item.severity === "error").length ?? 0;
    const warnings = result?.issues.filter((item) => item.severity === "warning").length ?? 0;
    return { errors, warnings };
  }, [result]);

  const readFile = async (file?: File) => {
    if (!file) return;
    setFileError("");
    setResult(null);
    setFileName(file.name);

    if (file.size > 10 * 1024 * 1024) {
      setFileError(t.tooLarge);
      return;
    }

    try {
      const parsed: unknown = JSON.parse(await file.text());
      setResult(validateCatalog(parsed));
    } catch {
      setFileError(t.readError);
    }
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragActive(false);
    void readFile(event.dataTransfer.files[0]);
  };

  const clearFile = () => {
    setFileName("");
    setFileError("");
    setResult(null);
  };

  const reportState = !result
    ? "waiting"
    : totals.errors > 0
      ? "blocked"
      : totals.warnings > 0
        ? "warnings"
        : "passed";

  return (
    <main className={styles.page} id="top">
      <header className={styles.header}>
        <Link className={styles.brand} href={homeHref} aria-label={t.back}>
          <span className={styles.brandMark}>A·E</span>
          <span>AI Compute<br />Economics Advisor</span>
        </Link>
        <Link className={styles.backLink} href={homeHref}>← {t.back}</Link>
        <div className={styles.languageSwitch} aria-label={t.language}>
          <button type="button" className={language === "zh" ? styles.active : ""} aria-pressed={language === "zh"} onClick={() => setLanguage("zh")}>中文</button>
          <button type="button" className={language === "en" ? styles.active : ""} aria-pressed={language === "en"} onClick={() => setLanguage("en")}>EN</button>
        </div>
      </header>

      <section className={styles.hero}>
        <div>
          <p className={styles.eyebrow}><span />{t.eyebrow}</p>
          <h1>{t.title}</h1>
          <p className={styles.intro}>{t.intro}</p>
        </div>
        <div className={styles.localNotice}>
          <span className={styles.localIcon}>⌂</span>
          <div><strong>{t.privateLabel}</strong><small>{t.privateNote}</small></div>
        </div>
      </section>

      <section className={styles.workflowSection}>
        <div className={styles.sectionHeading}>
          <div><span>01</span><h2>{t.workflow}</h2></div>
          <p>{t.workflowHint}</p>
        </div>
        <ol className={styles.workflow}>
          {[
            [t.uploadStep, t.uploadStepNote, true],
            [t.validateStep, t.validateStepNote, true],
            [t.reviewStep, t.reviewStepNote, false],
            [t.publishStep, t.publishStepNote, false],
          ].map(([title, note, enabled], index) => (
            <li key={String(title)} className={enabled ? styles.enabledStep : styles.futureStep}>
              <div><span>{String(index + 1).padStart(2, "0")}</span><i>{enabled ? "✓" : "→"}</i></div>
              <strong>{title}</strong>
              <p>{note}</p>
              <small>{enabled ? t.available : t.later}</small>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.workspace}>
        <div className={styles.uploadPanel}>
          <div className={styles.panelHeading}>
            <span>02</span>
            <div><h2>{t.uploadTitle}</h2><p>{t.uploadHint}</p></div>
          </div>
          <label
            className={`${styles.dropZone} ${dragActive ? styles.dragActive : ""}`}
            onDragEnter={(event) => { event.preventDefault(); setDragActive(true); }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
          >
            <input type="file" accept="application/json,.json" onChange={(event) => void readFile(event.target.files?.[0])} />
            <span className={styles.uploadIcon}>＋</span>
            <strong>{fileName || t.drop}</strong>
            <u>{fileName ? t.replace : t.browse}</u>
            <small>{t.fileLimit}</small>
          </label>
          {fileError ? <div className={styles.fileError} role="alert"><span>!</span>{fileError}</div> : null}
          <div className={styles.uploadActions}>
            <a href="/data-templates/catalog-import-template.json" download>{t.download}<span>↓</span></a>
            {fileName ? <button type="button" onClick={clearFile}>{t.clear}</button> : null}
          </div>
          <p className={styles.safetyNote}><span>i</span>{t.noPublish}</p>
        </div>

        <div className={styles.reportPanel}>
          <div className={styles.panelHeading}>
            <span>03</span>
            <div><h2>{t.report}</h2><p>{fileName ? `${t.selectedFile}: ${fileName}` : t.waiting}</p></div>
          </div>

          <div className={`${styles.reportStatus} ${styles[reportState]}`}>
            <span>{reportState === "passed" ? "✓" : reportState === "waiting" ? "·" : "!"}</span>
            <div>
              <strong>{t[reportState]}</strong>
              <p>{t[`${reportState}Body` as "waitingBody" | "passedBody" | "warningsBody" | "blockedBody"]}</p>
            </div>
          </div>

          {result ? (
            <>
              <div className={styles.summaryRow}>
                <div><strong>{result.totalRecords}</strong><span>{t.records}</span></div>
                <div><strong>{totals.errors}</strong><span>{t.errorsLabel}</span></div>
                <div><strong>{totals.warnings}</strong><span>{t.warningsLabel}</span></div>
              </div>
              <div className={styles.collectionCounts}>
                {collectionDefinitions.map((definition) => (
                  <div key={definition.key}><span>{language === "zh" ? definition.zh : definition.en}</span><strong>{result.counts[definition.key]}</strong></div>
                ))}
              </div>
              <div className={styles.issueList} aria-live="polite">
                {result.issues.length ? result.issues.map((item, index) => (
                  <article key={`${item.path}-${index}`} className={item.severity === "error" ? styles.issueError : styles.issueWarning}>
                    <span>{item.severity === "error" ? "!" : "△"}</span>
                    <div><strong>{item[language]}</strong><small>{t.path}: <code>{item.path}</code></small></div>
                  </article>
                )) : (
                  <article className={styles.issueSuccess}><span>✓</span><div><strong>{t.noIssues}</strong><small>{t.noIssuesBody}</small></div></article>
                )}
              </div>
            </>
          ) : null}
        </div>
      </section>

      <section className={styles.catalogSection}>
        <div className={styles.sectionHeading}>
          <div><span>04</span><h2>{t.catalogMap}</h2></div>
          <p>{t.catalogMapHint}</p>
        </div>
        <div className={styles.catalogGrid}>
          {collectionDefinitions.map((definition) => (
            <article key={definition.key}>
              <span>{definition.code}</span>
              <h3>{language === "zh" ? definition.zh : definition.en}</h3>
              <small>{t.fields}</small>
              <p>{definition.fields}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.guardrailSection}>
        <div className={styles.guardrailCard}>
          <p className={styles.cardKicker}>VALIDATION</p>
          <h2>{t.guardrails}</h2>
          <ul>{t.guardrailsList.map((item) => <li key={item}><span>✓</span>{item}</li>)}</ul>
        </div>
        <div className={styles.nextCard}>
          <p className={styles.cardKicker}>NEXT STEP</p>
          <h2>{t.nextTitle}</h2>
          <p>{t.nextBody}</p>
          <button type="button" disabled>{t.approvalDisabled}<span>⌁</span></button>
          <small>{t.approvalNote}</small>
        </div>
      </section>

      <footer className={styles.footer}><span className={styles.brandMark}>A·E</span><p>{t.footer}</p><a href="#top">↑ Top</a></footer>
    </main>
  );
}
