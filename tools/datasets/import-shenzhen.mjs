#!/usr/bin/env node
/**
 * Import the `shenzhen` city into the published static dataset.
 *
 * WHY THIS SHAPE
 * --------------
 * `pnpm data:build` regenerates `datasets/public-data` from
 * `datasets/fixtures/dev-registry.json` and wipes the output directory first
 * (tools/dataset-builder/build.mjs: rmSync(outDir)). A city written straight into
 * `datasets/public-data` therefore disappears on the next build. So the importer
 * writes the *input* the publisher actually reads — the candidate registry — and
 * then invokes the same fail-closed builder, which produces
 * `datasets/public-data/cities/shenzhen/*.json`, the manifest entry and the
 * `cities/index.json` entry. There is exactly one publication gate
 * (packages/static-data/src/validate.ts) and it is not bypassed here.
 *
 * PROVENANCE
 * ----------
 * The only input is the Shenzhen materials pack (path via --pack, or the
 * default desktop path). Everything in CURATED below is transcribed from that
 * pack: no place, rule, observation, facility or source URL is invented. Two
 * independent guards enforce it:
 *   1. every entity carries `anchor`, a verbatim passage of the pack; the
 *      importer fails if the passage is not found in the pack text;
 *   2. every source reference must resolve to a row S1..S30 of the pack's own
 *      source table, and the URL must match that row byte for byte.
 * A missing/anchor-less reference is a hard error, never a warning.
 *
 * Determinism / idempotence: ids are derived from stable keys (UUID-shaped
 * sha256), ordering follows the spec, JSON is prettier-formatted with the repo
 * config, and the demo candidates are re-emitted unchanged. Running it twice
 * produces the same registry bytes.
 *
 * Usage:
 *   node tools/datasets/import-shenzhen.mjs [--pack <file>] [--no-build] [--check]
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const prettier = await import("prettier").then((mod) => mod.default ?? mod);

const CITY = "shenzhen";
/** The pack states its own retrieval cut-off; we publish it as our retrieved_at. */
const RETRIEVED_AT = "2026-12-09T00:00:00";
/** When this import froze the pack. Not an observation date. */
const SUBMITTED_AT = "2026-12-09T00:00:00";
/**
 * Publication decision. The schema only distinguishes "reviewed" from
 * "development_fixture" (packages/static-data/src/types.ts). No human has
 * reviewed these records, so the bundle stays `development_fixture` and the
 * per-rule decision names the fixture reviewer rather than a person. That is a
 * placeholder for a real review, not a claim that one happened.
 */
const FIXTURE_DECISION = {
  final_decision: "APPROVED",
  reviewer: "development-fixture",
  reviewed_at: RETRIEVED_AT,
};

const DEFAULT_PACK =
  "C:\\Users\\Kaiser\\.pi-desktop\\scratch\\0d051122-60d5-4288-8bdf-994a59abae0b\\pasted\\" +
  "pasted-2aaf093e-7399-4b5f-b83f-1e4ab6301105-深圳宠物空间规定与事实素材包.md";

// ---------------------------------------------------------------------------
// Source register: rows S1..S30 of the pack's own source table (§九 来源清单).
// `imported: false` documents a source we looked at and deliberately did not
// publish (see docs/reports/SHENZHEN_IMPORT.md).
// ---------------------------------------------------------------------------
const SOURCE_REGISTER = [
  {
    ref: "S1",
    grade: "A",
    imported: true,
    url: "https://cgj.sz.gov.cn/xsmh/cgzf/jczdcjwt/content/post_9711096.html",
    title: "深圳市城管局《犬只能不能进入公园？》（2022-04-18）",
    source_type: "government_service",
    issuer: "深圳市城市管理和综合执法局",
    issued_at: "2022-04-18T00:00:00",
    directness: "direct",
    evidence_strength: "official_statement",
  },
  {
    ref: "S2",
    grade: "A",
    imported: true,
    url: "https://cgj.sz.gov.cn/gkmlpt/content/12/12886/post_12886581.html",
    title: "深圳市城管局《深圳有宠物公园吗？园区点位如何查找？》（2026-07-10）",
    source_type: "government_service",
    issuer: "深圳市城市管理和综合执法局",
    issued_at: "2026-07-10T00:00:00",
    directness: "direct",
    evidence_strength: "official_statement",
  },
  {
    ref: "S3",
    grade: "A",
    imported: false,
    url: "https://www.szrd.gov.cn/v2/zx/qwfb/hygg/content/post_1483747.html",
    title: "深圳人大《深圳经济特区公园条例》全文（2025-05-01 施行）",
    source_type: "statute_or_regulation",
    issuer: "深圳市人民代表大会常务委员会",
    issued_at: "2025-05-01T00:00:00",
    directness: "direct",
    evidence_strength: "primary_law",
  },
  {
    ref: "S4",
    grade: "A",
    imported: true,
    url: "https://cgj.sz.gov.cn/ydmh/zcg/content/post_11941958.html",
    title: "深圳市城管局《深圳经济特区公园条例》政策库版",
    source_type: "statute_or_regulation",
    issuer: "深圳市城市管理和综合执法局",
    issued_at: null,
    directness: "direct",
    evidence_strength: "primary_law",
  },
  {
    ref: "S5",
    grade: "A",
    imported: false,
    url: "https://www.sz.gov.cn/cn/xxgk/zfxxgj/zwdt/content/post_11941469.html",
    title: "深圳政府在线《〈深圳经济特区公园条例〉5月1日起实施》",
    source_type: "government_service",
    issuer: "深圳市人民政府",
    issued_at: null,
    directness: "secondary",
    evidence_strength: "official_statement",
  },
  {
    ref: "S6",
    grade: "A",
    imported: true,
    url: "https://www.sz.gov.cn/zfgb/2019/gb1129/content/post_6593345.html",
    title: "深圳政府在线《深圳市养犬管理条例》全文",
    source_type: "statute_or_regulation",
    issuer: "深圳市人民政府（公报）",
    issued_at: null,
    directness: "direct",
    evidence_strength: "primary_law",
  },
  {
    ref: "S7",
    grade: "A",
    imported: false,
    url: "https://www.gd.gov.cn/zwgk/wjk/zcfgk/content/post_2531963.html",
    title: "广东省政府门户网站《深圳市养犬管理条例》",
    source_type: "statute_or_regulation",
    issuer: "广东省人民政府",
    issued_at: null,
    directness: "direct",
    evidence_strength: "primary_law",
  },
  {
    ref: "S8",
    grade: "A",
    imported: true,
    url: "https://cgj.sz.gov.cn/zwgk/ztzl/ztzl1/pfjy/pfxc/content/post_12145953.html",
    title: "深圳市城管局 2025 年第一期以案释法典型案例（第 39 条罚则）",
    source_type: "government_service",
    issuer: "深圳市城市管理和综合执法局",
    issued_at: null,
    directness: "secondary",
    evidence_strength: "official_statement",
  },
  {
    ref: "S9",
    grade: "A",
    imported: false,
    url: "https://cgj.sz.gov.cn/zwgk/ztzl/ztzl1/pfjy/pfxc/content/post_11928926.html",
    title: "深圳市城管局 2024 年第四期以案释法典型案例",
    source_type: "government_service",
    issuer: "深圳市城市管理和综合执法局",
    issued_at: null,
    directness: "secondary",
    evidence_strength: "official_statement",
  },
  {
    ref: "S10",
    grade: "B",
    imported: true,
    url: "https://m.gmw.cn/2026-06/05/content_1304484763.htm",
    title: "光明网《公园直饮水点被狗舔喝，还不止一处！》（2026-06-05）",
    source_type: "external_web_reference",
    issuer: "光明网",
    issued_at: "2026-06-05T00:00:00",
    directness: "secondary",
    evidence_strength: "news_report",
  },
  {
    ref: "S11",
    grade: "A",
    imported: true,
    url: "https://szbbs.sznews.com/thread-4339871-1-61.html",
    title: "深圳论坛 / 深圳市公园管理中心关于莲花山公园遛狗管控答复（2025-12-15）",
    source_type: "government_service",
    issuer: "深圳市公园管理中心（经深圳论坛答复）",
    issued_at: "2025-12-15T00:00:00",
    directness: "secondary",
    evidence_strength: "official_statement",
  },
  {
    ref: "S12",
    grade: "A",
    imported: true,
    url: "https://www.szft.gov.cn/hdjlpt/detail?pid=3027553",
    title: "福田政府在线《梅林公园是否能带宠物进入》（2024-11-08）",
    source_type: "government_service",
    issuer: "福田区城市管理和综合执法局",
    issued_at: "2024-11-08T00:00:00",
    directness: "direct",
    evidence_strength: "official_statement",
  },
  {
    ref: "S13",
    grade: "A",
    imported: true,
    url: "https://www.szft.gov.cn/hdjlpt/detail?pid=3136580",
    title: "福田政府在线《福田红树林生态公园宠物狗入园情况咨询和反映》（2025-04-13）",
    source_type: "government_service",
    issuer: "福田区水务局",
    issued_at: "2025-04-13T00:00:00",
    directness: "direct",
    evidence_strength: "official_statement",
  },
  {
    ref: "S14",
    grade: "A",
    imported: false,
    url: "https://www.lg.gov.cn/zwfw/zdfw/csgl/yqfw/cjwt/content/post_11640938.html",
    title: "龙岗政府在线《可以携带宠物狗进入公园吗？》",
    source_type: "government_service",
    issuer: "龙岗区人民政府",
    issued_at: null,
    directness: "direct",
    evidence_strength: "official_statement",
  },
  {
    ref: "S15",
    grade: "A",
    imported: true,
    url: "https://www.szgm.gov.cn/hdjlpt/detail?pid=3298743",
    title: "光明区政府在线《建议大雁山森林公园允许中小型宠物狗进入》（2025-11-21）",
    source_type: "government_service",
    issuer: "光明区人民政府",
    issued_at: "2025-11-21T00:00:00",
    directness: "direct",
    evidence_strength: "official_statement",
  },
  {
    ref: "S16",
    grade: "A",
    imported: true,
    url: "https://www.sz.gov.cn/hdjlpt/detail?pid=2413794",
    title: "深圳政府在线《狗狗的问题》（市公园管理中心答复，2022）",
    source_type: "government_service",
    issuer: "深圳市公园管理中心",
    issued_at: null,
    directness: "direct",
    evidence_strength: "official_statement",
  },
  {
    ref: "S17",
    grade: "A",
    imported: true,
    url: "https://www.szft.gov.cn/en/life/dogservices/content/post_10767013.html",
    title: "福田政府在线英文版：景田北六街宠物公园设施介绍",
    source_type: "government_service",
    issuer: "福田区人民政府",
    issued_at: null,
    directness: "direct",
    evidence_strength: "official_statement",
  },
  {
    ref: "S18",
    grade: "B",
    imported: true,
    url: "http://www.szdaily.com/content/2026-03/27/content_31993932.htm",
    title: "深圳日报《List of Shenzhen's pet parks (select)》（2026-03-27）",
    source_type: "external_web_reference",
    issuer: "深圳日报",
    issued_at: "2026-03-27T00:00:00",
    directness: "secondary",
    evidence_strength: "news_report",
  },
  {
    ref: "S19",
    grade: "B",
    imported: true,
    url: "https://mp.weixin.qq.com/s?src=11&timestamp=1796829205&ver=7138",
    title: "罗湖发布《空地变乐园！罗湖微更新，处处有惊喜》（泥岗东路口袋公园）",
    source_type: "external_web_reference",
    issuer: "罗湖发布（微信公众号）",
    issued_at: null,
    directness: "secondary",
    evidence_strength: "news_report",
  },
  {
    ref: "S20",
    grade: "C",
    imported: true,
    url: "https://m.bendibao.com/show1009084.html",
    title: "深圳本地宝《深圳宠物公园名单（截至2026年7月29日整理）》",
    source_type: "external_web_reference",
    issuer: "深圳本地宝",
    issued_at: "2026-07-29T00:00:00",
    directness: "tertiary",
    evidence_strength: "ugc_listing",
  },
  {
    ref: "S21",
    grade: "C",
    imported: false,
    url: "https://m.bendibao.com/show1009077.html",
    title: "深圳本地宝《深圳可以带宠物的公园有哪些》",
    source_type: "external_web_reference",
    issuer: "深圳本地宝",
    issued_at: null,
    directness: "tertiary",
    evidence_strength: "ugc_listing",
  },
  {
    ref: "S22",
    grade: "C",
    imported: true,
    url: "https://mp.weixin.qq.com/s?__biz=MzY5MTQwMTAyNw==&mid=2247483694&idx=1&sn=8fb7d1ec4d84184615992031e48e5363",
    title: "鹏城宠物频道《深圳宠物友好场所地图》（2026-08，含与官方冲突的深圳湾条目）",
    source_type: "external_web_reference",
    issuer: "鹏城宠物频道（微信公众号）",
    issued_at: "2026-08-01T00:00:00",
    directness: "tertiary",
    evidence_strength: "ugc_listing",
  },
  {
    ref: "S23",
    grade: "C",
    imported: false,
    url: "https://mp.weixin.qq.com/s?__biz=MzcwNjUwNDQzNA==&mid=2247483946&idx=1&sn=c2fd04046b9955258e4ddc553da35a0b",
    title: "PETWOS 智宠舱《深圳宠物友好地图：十二家宠物友好公园》",
    source_type: "external_web_reference",
    issuer: "PETWOS 智宠舱（微信公众号）",
    issued_at: null,
    directness: "tertiary",
    evidence_strength: "ugc_listing",
  },
  {
    ref: "S24",
    grade: "C",
    imported: false,
    url: "https://mp.weixin.qq.com/s?__biz=MjM5MTkzODU2MQ==&mid=2653137551&idx=2&sn=015e6d9303152c2046ea02c4c7ee6757",
    title: '深圳市犬类保护协会《从"宠物禁入"到"宠物友好"：福田区实践》',
    source_type: "external_web_reference",
    issuer: "深圳市犬类保护协会",
    issued_at: null,
    directness: "tertiary",
    evidence_strength: "ugc_listing",
  },
  {
    ref: "S25",
    grade: "B",
    imported: false,
    url: "http://mp.weixin.qq.com/s?__biz=MzUxNDEzNDg2Nw==&mid=2248656672&idx=1&sn=d0d57e2123cd5175868f0edcd33c8eaf",
    title: "深圳晚报《深圳一居民遛狗不牵绳被罚500元》（2025）",
    source_type: "external_web_reference",
    issuer: "深圳晚报",
    issued_at: null,
    directness: "secondary",
    evidence_strength: "news_report",
  },
  {
    ref: "S26",
    grade: "A",
    imported: false,
    url: "https://mp.weixin.qq.com/s?__biz=MzU2MTY5NDE1Mw==&mid=2247949441&idx=3&sn=5620c0aaf9ad9f9d3128cd66ae5400b7",
    title: "i深圳《这些犬，深圳禁养！》（含 25 种禁养烈性犬）",
    source_type: "government_service",
    issuer: "i深圳",
    issued_at: null,
    directness: "direct",
    evidence_strength: "official_statement",
  },
  {
    ref: "S27",
    grade: "B",
    imported: true,
    url: "https://static.nfnews.com/content/202405/13/c8868123.html",
    title: "南方日报《毛孩子也有商场、候机厅…宠物友好，深圳已在 Next Level》（H239 巴士）",
    source_type: "external_web_reference",
    issuer: "南方日报",
    issued_at: null,
    directness: "secondary",
    evidence_strength: "news_report",
  },
  {
    ref: "S28",
    grade: "A",
    imported: false,
    url: "https://www.sz.gov.cn/hdjlpt/detail?pid=3329022",
    title: "深圳政府在线：深圳湾公园吸烟投诉及园方管控答复（2025）",
    source_type: "government_service",
    issuer: "深圳市人民政府",
    issued_at: null,
    directness: "direct",
    evidence_strength: "official_statement",
  },
  {
    ref: "S29",
    grade: "B",
    imported: false,
    url: "https://www.sina.cn/news/detail/5320590772932237.html",
    title: '新浪网《"小狗也有直饮水"！深圳公园宠物补水站被刷屏》',
    source_type: "external_web_reference",
    issuer: "新浪网",
    issued_at: null,
    directness: "secondary",
    evidence_strength: "news_report",
  },
  {
    ref: "S30",
    grade: "C",
    imported: true,
    // The pack gives no URL for S30 ("腾讯地图检索结果") — published with url:null
    // and used only for the one coordinate the pack itself prints.
    url: null,
    title: "腾讯地图 POI：景田北六街公园-宠物主题公园坐标与评价",
    source_type: "external_web_reference",
    issuer: "腾讯地图",
    issued_at: null,
    directness: "tertiary",
    evidence_strength: "ugc_poi",
  },
];

// ---------------------------------------------------------------------------
// Curated city spec. Every `anchor` is a verbatim passage of the pack.
// ---------------------------------------------------------------------------
const GATES = { days: [0, 1, 2, 3, 4, 5, 6] };

const PLACES = [
  {
    key: "bay-park",
    display_name: "深圳湾公园",
    aliases: ["深圳湾公园滨海长廊", "滨海休闲带"],
    area: ["sz-nanshan", "南山区"],
    category: "park",
    address: null,
    location: null,
    anchor: "深圳湾公园（南山区，滨海休闲带）",
    zones: [
      { key: "bay-whole", display_name: "全园", zone_type: "area", notes: null },
      {
        key: "bay-sunset-fountain",
        display_name: "日落剧场附近直饮水点",
        zone_type: "facility_area",
        notes: "人用直饮水供水点；2026-06 犬只舔饮事件发生处（素材包 S10）。",
        anchor: "日落剧场附近直饮水供水点",
      },
    ],
    facilities: [
      {
        key: "bay-fountain",
        zone: "bay-sunset-fountain",
        facility_type: "drinking_water",
        purpose: "human_drinking",
        notes: "直饮水供水点，供人使用。设施牌原本只写「讲公德，禁洗手、吐痰」，未提宠物（S10）。",
        anchor: "讲公德，禁洗手、吐痰",
      },
      {
        key: "bay-signage",
        zone: null,
        facility_type: "signage",
        purpose: "visitor_notice",
        notes: "园内提示牌文字未含宠物条款；园方称将加强巡查（S10）。",
        anchor: "未提宠物",
      },
    ],
    rules: [
      {
        key: "bay-dog-prohibited",
        animal_scope: "dog",
        action: "enter",
        effect: "prohibited",
        status: "current",
        zone: null,
        conditions: [],
        source: "S6",
        layer: "LEGAL",
        mandatory: "MANDATORY",
        scope_exact: "公园（《深圳市养犬管理条例》第二十四条）",
        anchor: "禁止携带犬只进入",
      },
      {
        key: "bay-service-dog-allowed",
        animal_scope: "service_dog",
        action: "enter",
        effect: "allowed",
        status: "current",
        zone: null,
        conditions: [],
        source: "S6",
        layer: "LEGAL",
        mandatory: "MANDATORY",
        scope_exact: "导盲犬、扶助犬例外（《深圳市养犬管理条例》第二十四条）",
        anchor: "盲人携带导盲犬、肢体重残人携带扶助犬",
      },
      {
        key: "bay-pet-prohibited-operator",
        animal_scope: "ordinary_pet",
        action: "enter",
        effect: "prohibited",
        status: "current",
        zone: null,
        conditions: [],
        source: "S10",
        layer: "OPERATOR",
        mandatory: "MANDATORY",
        scope_exact: "园方对媒体的口头口径（未见到书面游园守则）",
        anchor: "公园是禁止宠物进入的",
      },
    ],
    observations: [
      {
        key: "bay-fountain-incident",
        zone: "bay-sunset-fountain",
        fact_type: "media_report_incident",
        observed_at: "2026-06-05T00:00:00",
        contradicts: "bay-dog-prohibited",
        source: "S10",
        anchor: "反复舔舐出水口",
        summary:
          "2026-06 网友视频：深圳湾公园日落剧场附近直饮水供水点，一只金毛在主人协助下攀上平台反复舔舐出水口。园方处置：设备彻底消杀、更换全部水龙头、线索移交执法部门对责任人索赔追责、加强巡查（S10）。",
      },
      {
        key: "bay-ugc-guide-conflict",
        zone: null,
        fact_type: "ugc_guide_vs_official",
        // The pack states only the month (2026-08); recorded at month start and
        // disclosed here rather than silently inventing a day.
        observed_at: "2026-08-01T00:00:00",
        contradicts: "bay-dog-prohibited",
        source: "S22",
        anchor: "周末遛狗胜地",
        summary:
          "自媒体《深圳宠物友好场所地图》把「深圳湾公园滨海长廊」列为「周末遛狗胜地，海风+日落+草坪，需牵绳，部分入口高峰期限流，建议早 7-9 点或傍晚 5 点后」，与官方禁令直接矛盾（S22）。素材包只给出 2026-08，日期按月初记录。",
      },
      {
        key: "bay-operator-statement",
        zone: null,
        fact_type: "operator_statement_to_media",
        observed_at: "2026-06-05T00:00:00",
        contradicts: null,
        source: "S10",
        anchor: "后续会加强巡查",
        summary: "2026-06 园方对媒体明确「公园是禁止宠物进入的」，后续会加强巡查（S10）。",
      },
    ],
    evidence: [
      {
        key: "bay-law-24",
        source: "S6",
        rule: "bay-dog-prohibited",
        reality: null,
        excerpt:
          "第二十四条：禁止携带犬只进入「公园、社区公共健身场所、候车厅、候机室等公共场所」；例外仅为盲人携带导盲犬、肢体重残人携带扶助犬。",
      },
      {
        key: "bay-qa-24",
        source: "S1",
        rule: "bay-dog-prohibited",
        reality: null,
        excerpt:
          "市城管局「犬只能不能进入公园？」问答页发布时间 2022-04-18，至今仍按第二十四条答复。",
      },
      {
        key: "bay-penalty",
        source: "S8",
        rule: "bay-dog-prohibited",
        reality: null,
        excerpt:
          "违反第二十三、二十四、二十五条……管理单位可以暂扣其犬只，由区主管部门给予警告，并处 500 元罚款。",
      },
      {
        key: "bay-operator",
        source: "S10",
        rule: "bay-pet-prohibited-operator",
        reality: null,
        excerpt: "2026-06 园方对媒体明确：「公园是禁止宠物进入的」，后续会加强巡查。",
      },
      {
        key: "bay-incident",
        source: "S10",
        rule: null,
        reality: "bay-fountain-incident",
        excerpt:
          "2026-06 网友视频：深圳湾公园日落剧场附近直饮水供水点，一只金毛在主人协助下攀上平台反复舔舐出水口。设施牌原本只写「讲公德，禁洗手、吐痰」，未提宠物。",
      },
      {
        key: "bay-ugc",
        source: "S22",
        rule: null,
        reality: "bay-ugc-guide-conflict",
        excerpt:
          "自媒体《深圳宠物友好场所地图》把「深圳湾公园滨海长廊」列为「周末遛狗胜地，海风+日落+草坪，需牵绳，部分入口高峰期限流，建议早 7-9 点或傍晚 5 点后」。",
      },
    ],
  },
  {
    key: "mangrove-park",
    display_name: "福田红树林生态公园",
    aliases: ["福田红树林生态公园"],
    area: ["sz-futian", "福田区"],
    category: "park",
    address: null,
    location: null,
    anchor: "福田红树林生态公园——「标识到位，但违规高发」",
    zones: [{ key: "mangrove-whole", display_name: "全园", zone_type: "area", notes: null }],
    facilities: [
      {
        key: "mangrove-signage",
        zone: null,
        facility_type: "signage",
        purpose: "pet_rule_notice",
        notes:
          "各主要出入口均贴有明显「禁止宠物入园」标识；区水务局答复将对周边显眼位置增设标识（S13）。",
        anchor: "各主要出入口均贴有明显标识",
      },
    ],
    rules: [
      {
        key: "mangrove-pets-prohibited",
        animal_scope: "ordinary_pet",
        action: "enter",
        effect: "prohibited",
        status: "current",
        zone: null,
        conditions: [],
        source: "S13",
        layer: "OPERATOR",
        mandatory: "MANDATORY",
        scope_exact: "公园入园须知（比市条例更宽：按「宠物」而非「犬只」）",
        anchor: "禁止携带宠物入园（导盲犬、辅助犬除外）",
      },
      {
        key: "mangrove-service-dog-allowed",
        animal_scope: "service_dog",
        action: "enter",
        effect: "allowed",
        status: "current",
        zone: null,
        conditions: [],
        source: "S13",
        layer: "OPERATOR",
        mandatory: "MANDATORY",
        scope_exact: "入园须知例外（导盲犬、辅助犬）",
        anchor: "导盲犬、辅助犬除外",
      },
    ],
    observations: [
      {
        key: "mangrove-complaint",
        zone: null,
        fact_type: "complaint_and_enforcement",
        observed_at: "2025-04-13T00:00:00",
        contradicts: "mangrove-pets-prohibited",
        source: "S13",
        anchor: "宠物狗入园情况频繁",
        summary:
          "居民投诉「宠物狗入园情况频繁，有时成群结队，更有遛狗不牵绳」；区水务局答复：加强园区巡逻及入口管控、周边显眼位置增设「禁止宠物入园」标识、对拒不配合者处罚或报送城管部门（S13）。",
      },
    ],
    evidence: [
      {
        key: "mangrove-notice",
        source: "S13",
        rule: "mangrove-pets-prohibited",
        reality: null,
        excerpt:
          "福田区水务局 2025-04-13 答复，依据公园入园须知禁止携带宠物入园（导盲犬、辅助犬除外）；理由是该园处于深圳湾红树林生态系统重要生态廊道，以生态保育立园。各主要出入口均贴有明显标识。",
      },
      {
        key: "mangrove-complaint",
        source: "S13",
        rule: null,
        reality: "mangrove-complaint",
        excerpt:
          "居民投诉「宠物狗入园情况频繁，有时成群结队，更有遛狗不牵绳」。区水务局回复措施：加强园区巡逻及入口管控、周边显眼位置增设「禁止宠物入园」标识、对拒不配合者处罚或报送城管部门。",
      },
    ],
  },
  {
    key: "meilin-park",
    display_name: "梅林公园",
    aliases: ["梅林公园（福田）"],
    area: ["sz-futian", "福田区"],
    category: "park",
    address: null,
    location: null,
    anchor: "梅林公园（福田）——「规定 + 标识 + 劝导」齐全的干净样本",
    zones: [{ key: "meilin-whole", display_name: "全园", zone_type: "area", notes: null }],
    facilities: [
      {
        key: "meilin-signage",
        zone: null,
        facility_type: "signage",
        purpose: "pet_rule_notice",
        notes: "听涛区北门、西门、南门出入口显著位置均设「禁止携带宠物入园」提示牌（S12）。",
        anchor: "听涛区北门、西门、南门",
      },
    ],
    rules: [
      {
        key: "meilin-pets-prohibited",
        animal_scope: "ordinary_pet",
        action: "enter",
        effect: "prohibited",
        status: "current",
        zone: null,
        conditions: [],
        source: "S12",
        layer: "OPERATOR",
        mandatory: "MANDATORY",
        scope_exact: "全园（依《深圳市养犬管理条例》第二十四条答复）",
        anchor: "全园禁止携带宠物进入",
      },
    ],
    observations: [
      {
        key: "meilin-enforcement",
        zone: null,
        fact_type: "enforcement_practice",
        observed_at: "2024-11-08T00:00:00",
        contradicts: null,
        source: "S12",
        anchor: "安保人员对携宠入园做文明劝导",
        summary:
          "福田区城管局 2024-11-08 答复：全园禁止携带宠物进入，主要出入口设提示牌，安保人员对携宠入园做文明劝导（S12）。",
      },
    ],
    evidence: [
      {
        key: "meilin-notice",
        source: "S12",
        rule: "meilin-pets-prohibited",
        reality: null,
        excerpt:
          "福田区城管局 2024-11-08 答复：依据第 24 条全园禁止携带宠物进入；听涛区北门、西门、南门出入口显著位置均设「禁止携带宠物入园」提示牌。",
      },
    ],
  },
  {
    key: "lianhuashan-park",
    display_name: "莲花山公园",
    aliases: ["莲花山公园（福田）"],
    area: ["sz-futian", "福田区"],
    category: "park",
    address: null,
    location: null,
    anchor: "莲花山公园（福田）——「执行层」证据",
    zones: [{ key: "lianhuashan-whole", display_name: "全园", zone_type: "area", notes: null }],
    facilities: [],
    rules: [
      {
        key: "lianhuashan-dog-prohibited",
        animal_scope: "dog",
        action: "enter",
        effect: "prohibited",
        status: "current",
        zone: null,
        conditions: [],
        source: "S1",
        layer: "LEGAL",
        mandatory: "MANDATORY",
        scope_exact: "公园（市城管局问答按第二十四条答复，未开列例外名单）",
        anchor: "至今仍按第二十四条答复",
      },
      {
        key: "lianhuashan-service-dog-allowed",
        animal_scope: "service_dog",
        action: "enter",
        effect: "allowed",
        status: "current",
        zone: null,
        conditions: [],
        source: "S6",
        layer: "LEGAL",
        mandatory: "MANDATORY",
        scope_exact: "导盲犬、扶助犬例外（《深圳市养犬管理条例》第二十四条）",
        anchor: "盲人携带导盲犬、肢体重残人携带扶助犬",
      },
    ],
    observations: [
      {
        key: "lianhuashan-enforcement",
        zone: null,
        fact_type: "enforcement_practice",
        observed_at: "2025-12-15T00:00:00",
        contradicts: "lianhuashan-dog-prohibited",
        source: "S11",
        anchor: "遛狗、骑自行车等现象缺乏管控",
        summary:
          "2025-12-15 市公园管理中心答复市民投诉「公园管理松懈，遛狗、骑自行车等现象缺乏管控」：强化入口/主干道/广场巡逻频次与定点值守、机动巡查+园内监控、完善园区提醒标识、加强劝阻引导与人员培训（S11）。",
      },
    ],
    evidence: [
      {
        key: "lianhuashan-enforcement",
        source: "S11",
        rule: null,
        reality: "lianhuashan-enforcement",
        excerpt:
          "2025-12-15 深圳市公园管理中心答复市民关于「公园管理松懈，遛狗、骑自行车等现象缺乏管控」的投诉：强化入口/主干道/广场巡逻频次与定点值守、机动巡查+园内监控、完善园区提醒标识、加强劝阻引导与人员培训。",
      },
      {
        key: "lianhuashan-city-qa",
        source: "S1",
        rule: "lianhuashan-dog-prohibited",
        reality: null,
        excerpt:
          "市城管局「犬只能不能进入公园？」问答页发布时间 2022-04-18，至今仍按第二十四条答复。",
      },
    ],
  },
  {
    key: "jingtian-pet-park",
    display_name: "景田北六街宠物主题公园",
    aliases: ["景田北六街宠物公园", "景田北六街宠物主题园"],
    area: ["sz-futian", "福田区"],
    category: "park",
    address: null,
    // The pack prints this coordinate explicitly for this site; S30 is the (url-less) POI source.
    location: { lat: 22.558213, lng: 114.035704 },
    coordinate_ref: "S30",
    anchor: "地图坐标约 (22.558213, 114.035704)",
    zones: [
      {
        key: "jingtian-pet-area",
        display_name: "宠物活动区",
        zone_type: "area",
        notes: "宠物活动区与休闲区分设（S17）。",
        anchor: "分宠物活动区与休闲区",
      },
      { key: "jingtian-leisure", display_name: "休闲区", zone_type: "area", notes: null },
    ],
    facilities: [
      {
        key: "jingtian-wash",
        zone: "jingtian-pet-area",
        facility_type: "hand_wash",
        purpose: "pet_cleaning",
        notes: "洗手池（S17）。",
        anchor: "洗手池",
      },
      {
        key: "jingtian-waste",
        zone: "jingtian-pet-area",
        facility_type: "waste_station",
        purpose: "animal_waste",
        notes: "宠物便池 / 拾便站（S17）。",
        anchor: "宠物便池/拾便站",
      },
      {
        key: "jingtian-training",
        zone: "jingtian-pet-area",
        facility_type: "training_equipment",
        purpose: "pet_activity",
        notes: "训练设施（S17）。",
        anchor: "训练设施",
      },
      {
        key: "jingtian-board",
        zone: "jingtian-pet-area",
        facility_type: "education_board",
        purpose: "visitor_education",
        notes: "宠物科普知识栏（S17）。",
        anchor: "宠物科普知识栏",
      },
    ],
    rules: [
      {
        key: "jingtian-dog-allowed",
        animal_scope: "dog",
        action: "enter",
        effect: "allowed",
        status: "current",
        zone: null,
        conditions: [],
        source: "S17",
        layer: "OPERATOR",
        mandatory: "MANDATORY",
        scope_exact: "深圳首个宠物主题社区公园（市城管/公园管理中心答复中的「允许携犬进入」样例）",
        anchor: "唯一/首个允许携犬进入",
      },
      {
        key: "jingtian-dog-conditional",
        animal_scope: "dog",
        action: "enter",
        effect: "conditional",
        status: "current",
        zone: null,
        conditions: [
          { condition_type: "registration_required", value_flag: true },
          { condition_type: "vaccination_required", value_flag: true },
          { condition_type: "leash_required", value_flag: true },
        ],
        source: "S16",
        layer: "LEGAL",
        mandatory: "MANDATORY",
        scope_exact: "按《深圳市养犬管理条例》执行：登记、免疫检疫、成年人牵领、携带号牌、束犬链",
        anchor: "犬只登记、免疫检疫、成年人牵领、携带号牌、束犬链",
      },
    ],
    observations: [],
    evidence: [
      {
        key: "jingtian-official",
        source: "S17",
        rule: "jingtian-dog-allowed",
        reality: null,
        excerpt:
          "官方定位：深圳首个宠物主题社区公园，市城管/公园管理中心多次答复中作为「唯一/首个允许携犬进入」的样例；地铁 9 号线梅景站 A2 出口。",
      },
      {
        key: "jingtian-conditions",
        source: "S16",
        rule: "jingtian-dog-conditional",
        reality: null,
        excerpt:
          "入园条件（2022 年市公园管理中心答复）：按《深圳市养犬管理条例》执行——犬只登记、免疫检疫、成年人牵领、携带号牌、束犬链。",
      },
      {
        key: "jingtian-legal-basis",
        source: "S4",
        rule: "jingtian-dog-allowed",
        reality: null,
        excerpt:
          "第四十五条：有条件的公园可设置独立、围合的宠物活动区域；市城管和综合执法部门应当制定、公布可携带宠物的公园名单，并明确携带宠物游园的行为规范。",
      },
      {
        key: "jingtian-official-list",
        source: "S2",
        rule: "jingtian-dog-allowed",
        reality: null,
        excerpt:
          "市城管局 2026-07-10 答复：市民可进入「深i公园」微信小程序 → 公园导览 → 左上角「按特色」→ 选择「宠物角」获取有宠物活动空间的公园信息。",
      },
    ],
  },
  {
    key: "dayanshan-park",
    display_name: "大雁山森林公园",
    aliases: [],
    area: ["sz-guangming", "光明区"],
    category: "park",
    address: "光明区入口处长圳社区（宠物游乐场位置，S18）",
    location: null,
    anchor: "大雁山森林公园宠物游乐场",
    zones: [
      {
        key: "dayanshan-main",
        display_name: "公园本体（游憩区）",
        zone_type: "area",
        notes: "2025-11 光明区答复仍称本体禁入（S15）。",
        anchor: "本体禁入",
      },
      {
        key: "dayanshan-pet-playground",
        display_name: "宠物游乐场",
        zone_type: "pet_area",
        notes: "园内的独立功能区，与本体分开管理（S15、S18）。",
        anchor: "园内宠物区属独立功能区",
      },
    ],
    facilities: [
      {
        key: "dayanshan-course",
        zone: "dayanshan-pet-playground",
        facility_type: "agility_course",
        purpose: "pet_activity",
        notes: "彩虹赛道（S18）。",
        anchor: "彩虹赛道",
      },
      {
        key: "dayanshan-platform",
        zone: "dayanshan-pet-playground",
        facility_type: "platform",
        purpose: "pet_activity",
        notes: "抬高平台（S18）。",
        anchor: "抬高平台",
      },
      {
        key: "dayanshan-toilet",
        zone: "dayanshan-pet-playground",
        facility_type: "pet_toilet",
        purpose: "animal_waste",
        notes: "宠物公厕（S18）。",
        anchor: "宠物公厕",
      },
      {
        key: "dayanshan-signage",
        zone: "dayanshan-pet-playground",
        facility_type: "signage",
        purpose: "visitor_education",
        notes: "文明养犬宣传牌（S18）。",
        anchor: "文明养犬宣传牌",
      },
    ],
    rules: [
      {
        key: "dayanshan-dog-prohibited",
        animal_scope: "dog",
        action: "enter",
        effect: "prohibited",
        status: "current",
        zone: null,
        conditions: [],
        source: "S15",
        layer: "OPERATOR",
        mandatory: "MANDATORY",
        scope_exact: "公园本体（受理「建议允许中小型宠物狗进入」后仍答复禁入）",
        anchor: "本体禁入，园内宠物区属独立功能区",
      },
      {
        key: "dayanshan-pet-zone-allowed",
        animal_scope: "dog",
        action: "enter",
        effect: "allowed",
        status: "current",
        zone: "dayanshan-pet-playground",
        conditions: [],
        source: "S15",
        layer: "OPERATOR",
        mandatory: "MANDATORY",
        scope_exact: "园内宠物区（独立功能区）",
        anchor: "园内宠物区属独立功能区",
      },
    ],
    observations: [
      {
        key: "dayanshan-reply",
        zone: null,
        fact_type: "official_reply",
        observed_at: "2025-11-21T00:00:00",
        contradicts: null,
        source: "S15",
        anchor: "建议大雁山森林公园允许中小型宠物狗进入",
        summary:
          "2025-11-21 光明区答复市民「建议大雁山森林公园允许中小型宠物狗进入」：本体仍禁入，园内宠物区属独立功能区（S15）。",
      },
      {
        key: "dayanshan-scope",
        zone: null,
        fact_type: "scope_divergence",
        observed_at: "2025-11-21T00:00:00",
        contradicts: null,
        source: "S15",
        anchor: "犬、猫、家禽及观赏鸟类",
        summary:
          "同一份光明区答复把「犬、猫、家禽及观赏鸟类」都纳入未经同意的室外公共场所禁入范围，口径宽于《深圳市养犬管理条例》只列犬只（S15）。",
      },
    ],
    evidence: [
      {
        key: "dayanshan-reply",
        source: "S15",
        rule: "dayanshan-dog-prohibited",
        reality: null,
        excerpt:
          "2025-11 光明区答复仍称「大雁山森林公园」本体禁入，园内宠物区属独立功能区，务必分区建模。",
      },
      {
        key: "dayanshan-playground",
        source: "S18",
        rule: "dayanshan-pet-zone-allowed",
        reality: null,
        excerpt:
          "大雁山森林公园宠物游乐场（光明）：入口处长圳社区，彩虹赛道、抬高平台、宠物公厕、文明养犬宣传牌。",
      },
    ],
  },
  {
    key: "nigang-dugout-pet-park",
    display_name: "泥岗东路宠物友好口袋公园",
    aliases: ["泥岗东路宠物友好口袋公园", "罗湖泥岗东路环岛公园"],
    area: ["sz-luohu", "罗湖区"],
    category: "park",
    address: "罗湖区泥岗东路（紧邻主干道的下沉式环岛）",
    location: null,
    anchor: "罗湖泥岗东路宠物友好口袋公园",
    zones: [
      {
        key: "nigang-pet-area",
        display_name: "宠物活动区（下沉式环岛）",
        zone_type: "pet_area",
        notes: "围栏、双层门，人、狗、行人动线分开（S19）。",
        anchor: "围栏、双层门",
      },
    ],
    facilities: [
      {
        key: "nigang-fence",
        zone: "nigang-pet-area",
        facility_type: "fence",
        purpose: "containment",
        notes: "围栏、全封闭高围栏（S19；自媒体补充）。",
        anchor: "全封闭高围栏",
      },
      {
        key: "nigang-gate",
        zone: "nigang-pet-area",
        facility_type: "double_gate",
        purpose: "containment",
        notes: "双层门（S19）。",
        anchor: "双层门",
      },
      {
        key: "nigang-water",
        zone: "nigang-pet-area",
        facility_type: "drinking_water",
        purpose: "pet_drinking",
        notes: "两处宠物专用饮水池；配饮水（S19；自媒体补充）。",
        anchor: "宠物专用饮水池",
      },
      {
        key: "nigang-shower",
        zone: "nigang-pet-area",
        facility_type: "shower",
        purpose: "pet_cleaning",
        notes: "配淋浴与清洁区（S19）。",
        anchor: "配饮水、淋浴、清洁区与主人座椅",
      },
      {
        key: "nigang-seat",
        zone: "nigang-pet-area",
        facility_type: "seating",
        purpose: "visitor_rest",
        notes: "主人座椅（S19）。",
        anchor: "主人座椅",
      },
    ],
    rules: [
      {
        key: "nigang-pet-allowed",
        animal_scope: "ordinary_pet",
        action: "enter",
        effect: "allowed",
        status: "current",
        zone: "nigang-pet-area",
        conditions: [],
        source: "S19",
        layer: "GUIDANCE",
        mandatory: "MANDATORY",
        normative_effect: "implied_by_named_pet_facility",
        scope_exact: "定位为「人宠共融」的宠物活动区（罗湖发布报道，未见管理方书面规则）",
        anchor: "人宠共融",
      },
    ],
    observations: [],
    evidence: [
      {
        key: "nigang-report",
        source: "S19",
        rule: "nigang-pet-allowed",
        reality: null,
        excerpt:
          "约 6000 ㎡ 下沉式环岛，紧邻泥岗东路主干道；利用街头零碎地块改造，罗湖首个「人宠共融」环岛公园。设围栏、双层门，分宠物训练区、活动区、清洁区，配饮水、淋浴、清洁区与主人座椅。",
      },
    ],
  },
  {
    key: "sihai-pet-playground",
    display_name: "四海公园宠物乐园",
    aliases: ["四海公园宠物乐园（东门旁）"],
    area: ["sz-nanshan", "南山区"],
    category: "park",
    address: "四海公园东门旁（S20）",
    location: null,
    anchor: "四海公园宠物乐园（东门旁）",
    zones: [
      {
        key: "sihai-pet-playground",
        display_name: "宠物乐园",
        zone_type: "pet_area",
        notes: "围栏小型宠物区，草坪开阔、人宠分区（S20）。",
        anchor: "围栏小型宠物区",
      },
    ],
    facilities: [
      {
        key: "sihai-fence",
        zone: "sihai-pet-playground",
        facility_type: "fence",
        purpose: "containment",
        notes: "围栏小型宠物区（S20）。",
        anchor: "围栏小型宠物区",
      },
      {
        key: "sihai-hurdle",
        zone: "sihai-pet-playground",
        facility_type: "training_equipment",
        purpose: "pet_activity",
        notes: "跨栏、跷跷板（S20）。",
        anchor: "跨栏、跷跷板",
      },
      {
        key: "sihai-water",
        zone: "sihai-pet-playground",
        facility_type: "drinking_water",
        purpose: "pet_drinking",
        notes: "饮水龙头（S20）。",
        anchor: "饮水龙头",
      },
      {
        key: "sihai-waste",
        zone: "sihai-pet-playground",
        facility_type: "waste_station",
        purpose: "animal_waste",
        notes: "拾便箱（S20）。",
        anchor: "拾便箱",
      },
    ],
    rules: [
      {
        key: "sihai-pet-allowed",
        animal_scope: "ordinary_pet",
        action: "enter",
        effect: "allowed",
        status: "current",
        zone: null,
        conditions: [],
        source: "S20",
        layer: "GUIDANCE",
        mandatory: "MANDATORY",
        normative_effect: "implied_by_named_pet_facility",
        scope_exact: "民间整理名单中的宠物乐园（非官方名单文件）",
        anchor: "四海公园宠物乐园",
      },
      {
        key: "sihai-opening-window",
        animal_scope: "ordinary_pet",
        action: "enter",
        effect: "conditional",
        status: "current",
        zone: null,
        conditions: [
          {
            condition_type: "time_windows",
            value_json: [{ days: GATES.days, start: "06:00", end: "22:00" }],
          },
        ],
        source: "S20",
        layer: "GUIDANCE",
        mandatory: "MANDATORY",
        scope_exact: "宠物乐园开放时间 06:00–22:00（民间整理名单）",
        anchor: "06:00–22:00",
      },
    ],
    observations: [],
    evidence: [
      {
        key: "sihai-listing",
        source: "S20",
        rule: "sihai-pet-allowed",
        reality: null,
        excerpt:
          "四海公园宠物乐园（东门旁）｜南山｜围栏小型宠物区、跨栏、跷跷板、饮水龙头、拾便箱；草坪开阔、人宠分区｜06:00–22:00，有配套停车场（车位有限）。",
      },
    ],
  },
  {
    key: "yunxi-pet-green",
    display_name: "云曦萌宠绿地小游园",
    aliases: ["云曦萌宠绿地小游园"],
    area: ["sz-baoan", "宝安区"],
    category: "park",
    address: null,
    location: null,
    anchor: "云曦萌宠绿地小游园",
    zones: [
      {
        key: "yunxi-large",
        display_name: "大型犬区",
        zone_type: "pet_area",
        notes: "大/中/小型犬分区（S20）。",
      },
      { key: "yunxi-medium", display_name: "中型犬区", zone_type: "pet_area", notes: null },
      { key: "yunxi-small", display_name: "小型犬区", zone_type: "pet_area", notes: null },
    ],
    facilities: [
      {
        key: "yunxi-partition",
        zone: null,
        facility_type: "partition",
        purpose: "containment",
        notes: "大/中/小型犬分区（S20）。",
        anchor: "大/中/小型犬分区",
      },
      {
        key: "yunxi-course",
        zone: null,
        facility_type: "training_equipment",
        purpose: "pet_activity",
        notes: "跑道、攀爬架、沙坑、隧道（S20）。",
        anchor: "跑道、攀爬架、沙坑、隧道",
      },
      {
        key: "yunxi-water",
        zone: null,
        facility_type: "drinking_water",
        purpose: "pet_drinking",
        notes: "每区宠物直饮水机（S20）。",
        anchor: "每区宠物直饮水机",
      },
    ],
    rules: [
      {
        key: "yunxi-pet-allowed",
        animal_scope: "ordinary_pet",
        action: "enter",
        effect: "allowed",
        status: "current",
        zone: null,
        conditions: [],
        source: "S20",
        layer: "GUIDANCE",
        mandatory: "MANDATORY",
        normative_effect: "implied_by_named_pet_facility",
        scope_exact: "民间整理名单中的萌宠绿地（非官方名单文件）",
        anchor: "云曦萌宠绿地小游园",
      },
    ],
    observations: [],
    evidence: [
      {
        key: "yunxi-listing",
        source: "S20",
        rule: "yunxi-pet-allowed",
        reality: null,
        excerpt:
          "云曦萌宠绿地小游园｜宝安｜约 1.3 万 ㎡，大/中/小型犬分区，跑道、攀爬架、沙坑、隧道，每区宠物直饮水机｜全天免费，配套停车场。",
      },
    ],
  },
  {
    key: "honghu-east-pet-playground",
    display_name: "洪湖东宠物乐园",
    aliases: ["洪湖东宠物乐园"],
    area: ["sz-luohu", "罗湖区"],
    category: "park",
    address: "近地铁 7 号线洪湖站 B 口（S20）",
    location: null,
    anchor: "洪湖东宠物乐园",
    zones: [
      {
        key: "honghu-east-pet-playground",
        display_name: "宠物乐园",
        zone_type: "pet_area",
        notes: "跳台、圆筒障碍、主人座椅（S20）。",
        anchor: "跳台、圆筒障碍",
      },
    ],
    facilities: [
      {
        key: "honghu-equipment",
        zone: "honghu-east-pet-playground",
        facility_type: "training_equipment",
        purpose: "pet_activity",
        notes: "跳台、圆筒障碍（S20）。",
        anchor: "跳台、圆筒障碍",
      },
      {
        key: "honghu-seat",
        zone: "honghu-east-pet-playground",
        facility_type: "seating",
        purpose: "visitor_rest",
        notes: "主人座椅（S20）。",
        anchor: "主人座椅",
      },
    ],
    rules: [
      {
        key: "honghu-pet-allowed",
        animal_scope: "ordinary_pet",
        action: "enter",
        effect: "allowed",
        status: "current",
        zone: null,
        conditions: [],
        source: "S20",
        layer: "GUIDANCE",
        mandatory: "MANDATORY",
        normative_effect: "implied_by_named_pet_facility",
        scope_exact: "民间整理名单中的宠物乐园（非官方名单文件）",
        anchor: "洪湖东宠物乐园",
      },
    ],
    observations: [],
    evidence: [
      {
        key: "honghu-listing",
        source: "S20",
        rule: "honghu-pet-allowed",
        reality: null,
        excerpt: "洪湖东宠物乐园｜罗湖｜近 7 号线洪湖站 B 口，跳台、圆筒障碍、主人座椅｜全天免费。",
      },
    ],
  },
  {
    key: "lianhua-bei-community-park",
    display_name: "莲花北社区公园",
    aliases: ["莲花北社区公园"],
    area: ["sz-futian", "福田区"],
    category: "park",
    address: null,
    location: null,
    anchor: "莲花北社区公园",
    zones: [
      {
        key: "lianhuabei-pet-area",
        display_name: "宠物活动区",
        zone_type: "pet_area",
        notes: "全围合 + 双层门（S18）。",
        anchor: "全围合 + 双层门",
      },
    ],
    facilities: [
      {
        key: "lianhuabei-gate",
        zone: "lianhuabei-pet-area",
        facility_type: "double_gate",
        purpose: "containment",
        notes: "全围合 + 双层门（S18）。",
        anchor: "全围合 + 双层门",
      },
      {
        key: "lianhuabei-equipment",
        zone: "lianhuabei-pet-area",
        facility_type: "training_equipment",
        purpose: "pet_activity",
        notes: "按犬只体型配置游乐设施（S18）。",
        anchor: "按犬只体型配置游乐设施",
      },
    ],
    rules: [
      {
        key: "lianhuabei-pet-allowed",
        animal_scope: "ordinary_pet",
        action: "enter",
        effect: "allowed",
        status: "current",
        zone: null,
        conditions: [],
        source: "S18",
        layer: "GUIDANCE",
        mandatory: "MANDATORY",
        normative_effect: "implied_by_named_pet_facility",
        scope_exact: "媒体选列名单（深圳日报，非全量官方名单）",
        anchor: "莲花北社区公园",
      },
    ],
    observations: [],
    evidence: [
      {
        key: "lianhuabei-listing",
        source: "S18",
        rule: "lianhuabei-pet-allowed",
        reality: null,
        excerpt: "莲花北社区公园｜福田｜全围合 + 双层门，按犬只体型配置游乐设施｜深圳日报选列。",
      },
    ],
  },
  {
    key: "lingzhi-park-pet-zone",
    display_name: "灵芝公园宠物区",
    aliases: ["灵芝公园宠物区"],
    area: ["sz-baoan", "宝安区"],
    category: "park",
    address: null,
    location: null,
    anchor: "灵芝公园宠物区",
    zones: [
      {
        key: "lingzhi-pet-zone",
        display_name: "宠物区",
        zone_type: "pet_area",
        notes: "再生材料设施（S18）。",
      },
    ],
    facilities: [
      {
        key: "lingzhi-equipment",
        zone: "lingzhi-pet-zone",
        facility_type: "training_equipment",
        purpose: "pet_activity",
        notes: "再生材料制作攀爬架等设施（S18）。",
        anchor: "再生材料制作攀爬架",
      },
    ],
    rules: [
      {
        key: "lingzhi-pet-allowed",
        animal_scope: "ordinary_pet",
        action: "enter",
        effect: "allowed",
        status: "current",
        zone: null,
        conditions: [],
        source: "S18",
        layer: "GUIDANCE",
        mandatory: "MANDATORY",
        normative_effect: "implied_by_named_pet_facility",
        scope_exact: "媒体选列名单（深圳日报，非全量官方名单）",
        anchor: "灵芝公园宠物区",
      },
    ],
    observations: [],
    evidence: [
      {
        key: "lingzhi-listing",
        source: "S18",
        rule: "lingzhi-pet-allowed",
        reality: null,
        excerpt: "灵芝公园宠物区｜宝安｜再生材料制作攀爬架等设施｜深圳日报选列。",
      },
    ],
  },
  {
    key: "longgang-river-pet-playground",
    display_name: "龙岗河干流宠物游乐场",
    aliases: ["龙岗河干流宠物游乐场"],
    area: ["sz-longgang", "龙岗区"],
    category: "park",
    address: null,
    location: null,
    anchor: "龙岗河干流宠物游乐场",
    zones: [
      {
        key: "longgang-river-playground",
        display_name: "宠物游乐场",
        zone_type: "pet_area",
        notes: "邻滨水绿道，经 U Dream Plaza 进入，傍晚遛宠热门（S18）。",
        anchor: "邻滨水绿道",
      },
    ],
    facilities: [
      {
        key: "longgang-river-playground",
        zone: "longgang-river-playground",
        facility_type: "pet_playground",
        purpose: "pet_activity",
        notes: "邻滨水绿道，经 U Dream Plaza 进入，傍晚遛宠热门（S18）。",
        anchor: "经 U Dream Plaza 进入",
      },
    ],
    rules: [
      {
        key: "longgang-river-pet-allowed",
        animal_scope: "ordinary_pet",
        action: "enter",
        effect: "allowed",
        status: "current",
        zone: null,
        conditions: [],
        source: "S18",
        layer: "GUIDANCE",
        mandatory: "MANDATORY",
        normative_effect: "implied_by_named_pet_facility",
        scope_exact: "媒体选列名单（深圳日报，非全量官方名单）",
        anchor: "龙岗河干流宠物游乐场",
      },
    ],
    observations: [],
    evidence: [
      {
        key: "longgang-river-listing",
        source: "S18",
        rule: "longgang-river-pet-allowed",
        reality: null,
        excerpt:
          "龙岗河干流宠物游乐场｜龙岗｜邻滨水绿道，经 U Dream Plaza 进入，傍晚遛宠热门｜深圳日报选列。",
      },
    ],
  },
  {
    key: "luofang-country-trail",
    display_name: "罗芳公园郊野径",
    aliases: ["罗芳公园郊野径"],
    area: ["sz-luohu", "罗湖区"],
    category: "park",
    address: null,
    location: null,
    anchor: "罗芳公园郊野径",
    zones: [
      {
        key: "luofang-trail",
        display_name: "郊野径（约 2 km 手作步道）",
        zone_type: "trail",
        notes: "深圳首条宠物友好郊野径；以现场公示为准（S18）。",
        anchor: "深圳首条宠物友好郊野径",
      },
    ],
    facilities: [
      {
        key: "luofang-trail",
        zone: "luofang-trail",
        facility_type: "hiking_trail",
        purpose: "pet_walk",
        notes: "约 2 km 土路手作步道（S18）。",
        anchor: "约 2 km 土路手作步道",
      },
      {
        key: "luofang-water",
        zone: "luofang-trail",
        facility_type: "drinking_water",
        purpose: "pet_drinking",
        notes: "沿途宠物饮水点（S18）。",
        anchor: "沿途宠物饮水点",
      },
    ],
    rules: [
      {
        key: "luofang-trail-allowed",
        animal_scope: "ordinary_pet",
        action: "walk",
        effect: "allowed",
        status: "current",
        zone: null,
        conditions: [],
        source: "S18",
        layer: "GUIDANCE",
        mandatory: "MANDATORY",
        normative_effect: "implied_by_named_pet_facility",
        scope_exact: "宠物友好郊野径（媒体选列；以现场公示为准）",
        anchor: "深圳首条宠物友好郊野径",
      },
    ],
    observations: [],
    evidence: [
      {
        key: "luofang-listing",
        source: "S18",
        rule: "luofang-trail-allowed",
        reality: null,
        excerpt:
          "罗芳公园郊野径｜罗湖｜深圳首条宠物友好郊野径，约 2 km 土路手作步道，沿途宠物饮水点｜以现场公示为准。",
      },
    ],
  },
  {
    key: "nanyou-community-pet-park",
    display_name: "南油社区宠物公园",
    aliases: ["南油社区宠物公园"],
    area: ["sz-nanshan", "南山区"],
    category: "park",
    address: null,
    location: null,
    anchor: "南油社区宠物公园",
    zones: [
      {
        key: "nanyou-pet-park",
        display_name: "宠物公园",
        zone_type: "pet_area",
        notes: "约 600 ㎡，独立围栏分区（S20）。",
        anchor: "独立围栏分区",
      },
    ],
    facilities: [
      {
        key: "nanyou-partition",
        zone: "nanyou-pet-park",
        facility_type: "fence",
        purpose: "containment",
        notes: "约 600 ㎡，独立围栏分区（S20）。",
        anchor: "约 600 ㎡，独立围栏分区",
      },
      {
        key: "nanyou-course",
        zone: "nanyou-pet-park",
        facility_type: "training_equipment",
        purpose: "pet_activity",
        notes: "跑道、攀爬土丘、绕杆、钻圈（S20）。",
        anchor: "跑道、攀爬土丘、绕杆、钻圈",
      },
      {
        key: "nanyou-toilet",
        zone: "nanyou-pet-park",
        facility_type: "pet_toilet",
        purpose: "animal_waste",
        notes: "宠物便池（S20）。",
        anchor: "宠物便池",
      },
      {
        key: "nanyou-wash",
        zone: "nanyou-pet-park",
        facility_type: "hand_wash",
        purpose: "pet_cleaning",
        notes: "洗手池（S20）。",
        anchor: "洗手池",
      },
    ],
    rules: [
      {
        key: "nanyou-pet-allowed",
        animal_scope: "ordinary_pet",
        action: "enter",
        effect: "allowed",
        status: "current",
        zone: null,
        conditions: [],
        source: "S20",
        layer: "GUIDANCE",
        mandatory: "MANDATORY",
        normative_effect: "implied_by_named_pet_facility",
        scope_exact: "民间整理名单中的社区宠物公园（非官方名单文件）",
        anchor: "南油社区宠物公园",
      },
    ],
    observations: [],
    evidence: [
      {
        key: "nanyou-listing",
        source: "S20",
        rule: "nanyou-pet-allowed",
        reality: null,
        excerpt:
          "南油社区宠物公园｜南山｜约 600 ㎡，独立围栏分区，跑道、攀爬土丘、绕杆、钻圈、宠物便池、洗手池｜全天免费。",
      },
    ],
  },
  {
    key: "hongqiao-park",
    display_name: "虹桥公园",
    // Deliberately rule-less: the pack records a facility event, not a pet rule.
    aliases: ["光明虹桥公园"],
    area: ["sz-guangming", "光明区"],
    category: "park",
    address: null,
    location: null,
    anchor: "光明区**虹桥公园**也有类似爆料",
    zones: [
      {
        key: "hongqiao-fountain",
        display_name: "直饮水点",
        zone_type: "facility_area",
        notes: "记者走访见一处直饮水点被围挡、立「设施维护中」告示（S10）。",
        anchor: "一处直饮水点被围挡",
      },
    ],
    facilities: [
      {
        key: "hongqiao-fountain",
        zone: "hongqiao-fountain",
        facility_type: "drinking_water",
        purpose: "human_drinking",
        notes: "一处直饮水点被围挡、立「设施维护中」告示（S10）。素材包未给出该园宠物规则。",
        anchor: "立「设施维护中」告示",
      },
    ],
    rules: [],
    observations: [
      {
        key: "hongqiao-fountain-boarded",
        zone: "hongqiao-fountain",
        fact_type: "media_report_incident",
        observed_at: "2026-06-05T00:00:00",
        contradicts: null,
        source: "S10",
        anchor: "虹桥公园",
        summary:
          "同期光明区虹桥公园也有类似直饮水点争议的爆料，记者走访见一处直饮水点被围挡、立「设施维护中」告示（S10）。素材包未记录该园宠物规则，因此本数据集对该园不设规则。",
      },
    ],
    evidence: [
      {
        key: "hongqiao-incident",
        source: "S10",
        rule: null,
        reality: "hongqiao-fountain-boarded",
        excerpt:
          "同期光明区虹桥公园也有类似爆料，记者走访见一处直饮水点被围挡、立「设施维护中」告示。",
      },
    ],
  },
  {
    key: "h239-pet-friendly-bus",
    display_name: "宠物友好巴士 H239 线",
    aliases: ["H239", "宠物友好巴士"],
    area: ["sz-city", "深圳市"],
    category: "transit",
    address: null,
    location: null,
    anchor: "宠物友好巴士 H239",
    zones: [],
    facilities: [],
    rules: [
      {
        key: "h239-pet-conditional",
        animal_scope: "ordinary_pet",
        action: "ride_transport",
        effect: "conditional",
        status: "current",
        zone: null,
        conditions: [
          { condition_type: "reservation_required", value_flag: true },
          // "仅周末和节假日开行": the weekend half is modellable; public holidays are not.
          {
            condition_type: "time_windows",
            value_json: [{ days: [0, 6], start: "00:00", end: "23:59" }],
          },
        ],
        source: "S27",
        layer: "OPERATOR",
        mandatory: "MANDATORY",
        scope_exact: "H239 宠物友好巴士（仅周末和节假日开行；节假日未建模）",
        anchor: "仅周末和节假日开行",
      },
    ],
    observations: [],
    evidence: [
      {
        key: "h239-report",
        source: "S27",
        rule: "h239-pet-conditional",
        reality: null,
        excerpt:
          "南方日报《毛孩子也有商场、候机厅…宠物友好，深圳已在 Next Level》（H239 巴士）。素材包补充：仅周末和节假日开行，需在「优点出行」App/小程序预约购票，上车出示养犬登记证（犬）或疫苗注射证明（猫）。",
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Deterministic UUID-shaped id derived from a stable key. */
function uuidFor(seed) {
  const hex = createHash("sha256").update(`petaccess/shenzhen/${seed}`).digest("hex");
  const variant = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `4${hex.slice(13, 16)}`,
    `${variant}${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join("-");
}

const sourceIdFor = (ref) => `sz-src-${ref.toLowerCase()}`;
const placeIdFor = (key) => uuidFor(`place/${key}`);
const zoneIdFor = (key) => uuidFor(`zone/${key}`);
const ruleIdFor = (key) => uuidFor(`rule/${key}`);
const realityIdFor = (key) => uuidFor(`reality/${key}`);
const facilityIdFor = (key) => uuidFor(`facility/${key}`);
const evidenceIdFor = (key) => `sz-ev-${key}`;
const candidateIdFor = (key) => `sz-candidate-${key}`;

/** Whitespace-insensitive form so an anchor can span a wrapped line. */
function normalizeAnchorText(text) {
  return text.replace(/\s+/g, "");
}

function readPack(path) {
  if (!existsSync(path)) return null;
  return readFileSync(path, "utf8");
}

/** Parse the pack's §九 source table into { ref, title, url } rows. */
function parsePackSourceTable(packText) {
  const rows = new Map();
  const linePattern = /^\|\s*(S\d+)\s*\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*$/gm;
  let match;
  while ((match = linePattern.exec(packText)) !== null) {
    const [, ref, title, url] = match;
    rows.set(ref, { ref, title, url: /^https?:\/\//.test(url) ? url : null });
  }
  return rows;
}

function assertPackMatchesRegister(packRows, register) {
  const problems = [];
  for (const entry of register) {
    const row = packRows.get(entry.ref);
    if (!row) {
      problems.push(`${entry.ref}: not present in the pack's source table`);
      continue;
    }
    if ((row.url ?? null) !== (entry.url ?? null)) {
      problems.push(
        `${entry.ref}: register url ${JSON.stringify(entry.url)} != pack url ${JSON.stringify(row.url)}`,
      );
    }
  }
  const known = new Set(register.map((entry) => entry.ref));
  const unknown = [...packRows.keys()].filter((ref) => !known.has(ref));
  if (unknown.length > 0) problems.push(`pack lists sources missing from the register: ${unknown}`);
  if (problems.length > 0) {
    throw new Error(`pack/register mismatch (fabrication guard):\n  - ${problems.join("\n  - ")}`);
  }
}

/** Every entity must quote the pack; a missing anchor is a hard failure. */
function assertAnchors(packText, entities) {
  const normalized = normalizeAnchorText(packText);
  const missing = [];
  for (const { label, anchor } of entities) {
    if (!anchor) {
      missing.push(`${label}: has no pack anchor`);
      continue;
    }
    if (!normalized.includes(normalizeAnchorText(anchor))) {
      missing.push(`${label}: anchor not found in pack — ${JSON.stringify(anchor)}`);
    }
  }
  if (missing.length > 0) {
    throw new Error(
      `import aborted: ${missing.length} entity/entities are not traceable to the pack:\n  - ` +
        missing.join("\n  - "),
    );
  }
  return entities.length;
}

/** Referential integrity inside the curated spec, before anything is written. */
function assertSpecIntegrity(register, places) {
  const problems = [];
  const importedSources = new Set(register.filter((e) => e.imported).map((e) => e.ref));
  const placeKeys = new Set();
  const zoneKeys = new Map();
  const ruleKeys = new Map();
  const realityKeys = new Map();
  const evidenceKeys = new Set();
  const facilityKeys = new Set();

  for (const place of places) {
    if (placeKeys.has(place.key)) problems.push(`duplicate place key ${place.key}`);
    placeKeys.add(place.key);
    for (const zone of place.zones ?? []) {
      if (zoneKeys.has(zone.key)) problems.push(`duplicate zone key ${zone.key}`);
      zoneKeys.set(zone.key, place.key);
    }
    for (const rule of place.rules ?? []) {
      if (ruleKeys.has(rule.key)) problems.push(`duplicate rule key ${rule.key}`);
      ruleKeys.set(rule.key, place.key);
    }
    for (const obs of place.observations ?? []) {
      if (realityKeys.has(obs.key)) problems.push(`duplicate reality key ${obs.key}`);
      realityKeys.set(obs.key, place.key);
    }
    for (const facility of place.facilities ?? []) {
      if (facilityKeys.has(facility.key)) problems.push(`duplicate facility key ${facility.key}`);
      facilityKeys.add(facility.key);
    }
    for (const evidence of place.evidence ?? []) {
      if (evidenceKeys.has(evidence.key)) problems.push(`duplicate evidence key ${evidence.key}`);
      evidenceKeys.add(evidence.key);
    }
  }

  for (const place of places) {
    for (const zone of place.zones ?? []) {
      if (zone.zone_type == null) problems.push(`zone ${zone.key} has no zone_type`);
    }
    for (const facility of place.facilities ?? []) {
      if (facility.zone != null && zoneKeys.get(facility.zone) !== place.key) {
        problems.push(
          `facility ${facility.key} references zone ${facility.zone} outside its place`,
        );
      }
    }
    for (const rule of place.rules ?? []) {
      if (!importedSources.has(rule.source)) {
        problems.push(`rule ${rule.key} cites ${rule.source}, which is not an imported source`);
      }
      if (rule.zone != null && zoneKeys.get(rule.zone) !== place.key) {
        problems.push(`rule ${rule.key} references zone ${rule.zone} outside its place`);
      }
      if (!["allowed", "prohibited", "conditional"].includes(rule.effect)) {
        problems.push(`rule ${rule.key} has unknown effect ${rule.effect}`);
      }
      if (rule.effect === "allowed" && (rule.conditions ?? []).length > 0) {
        problems.push(`rule ${rule.key} is allowed but carries conditions; author it conditional`);
      }
      if (rule.effect === "conditional" && (rule.conditions ?? []).length === 0) {
        problems.push(`rule ${rule.key} is conditional but carries no condition`);
      }
    }
    for (const obs of place.observations ?? []) {
      if (!importedSources.has(obs.source)) {
        problems.push(`observation ${obs.key} cites ${obs.source}, not an imported source`);
      }
      if (!obs.observed_at) problems.push(`observation ${obs.key} has no observed_at`);
      if (obs.contradicts != null && ruleKeys.get(obs.contradicts) !== place.key) {
        problems.push(
          `observation ${obs.key} contradicts rule ${obs.contradicts} in another place`,
        );
      }
    }
    for (const evidence of place.evidence ?? []) {
      if (!importedSources.has(evidence.source)) {
        problems.push(`evidence ${evidence.key} cites ${evidence.source}, not an imported source`);
      }
      if (evidence.rule != null && ruleKeys.get(evidence.rule) !== place.key) {
        problems.push(`evidence ${evidence.key} points at rule ${evidence.rule} in another place`);
      }
      if (evidence.reality != null && realityKeys.get(evidence.reality) !== place.key) {
        problems.push(
          `evidence ${evidence.key} points at observation ${evidence.reality} elsewhere`,
        );
      }
      if (evidence.rule == null && evidence.reality == null) {
        problems.push(`evidence ${evidence.key} is attached to nothing`);
      }
      if (!evidence.excerpt) problems.push(`evidence ${evidence.key} has no excerpt`);
    }
  }

  if (problems.length > 0) {
    throw new Error(
      `curated spec is inconsistent (${problems.length}):\n  - ` + problems.join("\n  - "),
    );
  }
  return {
    places: placeKeys.size,
    zones: zoneKeys.size,
    rules: ruleKeys.size,
    reality: realityKeys.size,
    facilities: facilityKeys.size,
    evidence: evidenceKeys.size,
    sources: importedSources.size,
  };
}

// ---------------------------------------------------------------------------
// Materialisation: spec -> registry candidates
// ---------------------------------------------------------------------------
function citedRefs(place) {
  const refs = new Set();
  for (const rule of place.rules ?? []) refs.add(rule.source);
  for (const obs of place.observations ?? []) refs.add(obs.source);
  for (const item of place.evidence ?? []) refs.add(item.source);
  if (place.coordinate_ref) refs.add(place.coordinate_ref);
  return refs;
}

/**
 * Which place cites which pack source. A source cited by two places needs two
 * citation ids: the registry gate resolves sources per candidate, while the
 * bundle gate forbids a duplicate source_id inside one city. Both are real
 * rules, so the importer satisfies both instead of picking a winner.
 */
function citeUsage() {
  const usage = new Map();
  for (const place of PLACES) {
    for (const ref of citedRefs(place)) {
      const set = usage.get(ref) ?? new Set();
      set.add(place.key);
      usage.set(ref, set);
    }
  }
  return usage;
}

function sourceIdForPlace(ref, placeKey, usage) {
  return (usage.get(ref)?.size ?? 0) > 1 ? `${sourceIdFor(ref)}-${placeKey}` : sourceIdFor(ref);
}

function buildSources(register, place, usage) {
  const byRef = new Map(register.map((entry) => [entry.ref, entry]));
  return [...citedRefs(place)]
    .sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)))
    .map((ref) => {
      const entry = byRef.get(ref);
      return {
        source_id: sourceIdForPlace(ref, place.key, usage),
        source_type: entry.source_type,
        title: entry.title,
        url: entry.url,
        issuer: entry.issuer,
        directness: entry.directness,
        scope: "深圳",
        issued_at: entry.issued_at,
        retrieved_at: RETRIEVED_AT,
        rights: entry.source_type === "statute_or_regulation" ? "public_law" : "public_statement",
        issuer_verification: "not_verified_by_this_import",
        evidence_strength: entry.evidence_strength,
      };
    });
}

function buildCandidates(register) {
  const sourceByRef = new Map(register.map((entry) => [entry.ref, entry]));
  const usage = citeUsage();
  return PLACES.map((place) => {
    const placeId = placeIdFor(place.key);
    const zones = (place.zones ?? []).map((zone) => ({
      zone_id: zoneIdFor(zone.key),
      place_id: placeId,
      display_name: zone.display_name,
      zone_type: zone.zone_type,
      notes: zone.notes ?? null,
    }));
    const facilities = (place.facilities ?? []).map((facility) => ({
      facility_id: facilityIdFor(facility.key),
      place_id: placeId,
      zone_id: facility.zone ? zoneIdFor(facility.zone) : null,
      facility_type: facility.facility_type,
      purpose: facility.purpose,
      notes: facility.notes ?? null,
    }));
    const rules = (place.rules ?? []).map((rule) => {
      const entry = sourceByRef.get(rule.source);
      return {
        id: ruleIdFor(rule.key),
        animal_scope: rule.animal_scope,
        action: rule.action,
        effect: rule.effect,
        status: rule.status ?? "current",
        place_id: placeId,
        zone_id: rule.zone ? zoneIdFor(rule.zone) : null,
        conditions: rule.conditions ?? [],
        source_id: sourceIdForPlace(rule.source, place.key, usage),
        effective_from: rule.effective_from ?? null,
        effective_to: rule.effective_to ?? null,
        supersedes_rule_id: null,
        rule_layer: rule.layer ?? null,
        mandatory_level: rule.mandatory ?? null,
        normative_effect: rule.normative_effect ?? null,
        operator_obligations: null,
        holder_scope: null,
        source_scope_exact: rule.scope_exact ?? null,
        subject_scope_normalized: null,
        normalization_type: null,
        last_verified_at: null,
        decision: {
          ...FIXTURE_DECISION,
          note:
            `transcribed from ${entry.ref} (${entry.grade}-grade source); ` +
            "no human review decision exists — published as development_fixture only",
        },
      };
    });
    const reality = (place.observations ?? []).map((obs) => ({
      reality_id: realityIdFor(obs.key),
      place_id: placeId,
      zone_id: obs.zone ? zoneIdFor(obs.zone) : null,
      fact_type: obs.fact_type,
      observed_at: obs.observed_at,
      submitted_at: SUBMITTED_AT,
      verified_at: null,
      source_id: sourceIdForPlace(obs.source, place.key, usage),
      contradicts_rule_id: obs.contradicts ? ruleIdFor(obs.contradicts) : null,
      publishable: true,
      summary: obs.summary,
    }));
    const evidence = (place.evidence ?? []).map((item) => ({
      evidence_id: evidenceIdFor(item.key),
      source_id: sourceIdForPlace(item.source, place.key, usage),
      rule_id: item.rule ? ruleIdFor(item.rule) : null,
      reality_id: item.reality ? realityIdFor(item.reality) : null,
      excerpt: item.excerpt,
      captured_at: RETRIEVED_AT,
    }));

    return {
      candidate_id: candidateIdFor(place.key),
      note:
        "Imported from the Shenzhen materials pack by tools/datasets/import-shenzhen.mjs. " +
        "Real venue, real cited sources; no human review decision — development_fixture only.",
      place: {
        place_id: placeId,
        display_name: place.display_name,
        aliases: place.aliases ?? [],
        // Romanisation is deliberately empty: the pack prints none, and inventing
        // a pinyin form would be a fabricated field about a real name.
        pinyin: [],
        brand_id: null,
        brand_name: null,
        city_id: CITY,
        administrative_area_id: place.area?.[0] ?? null,
        administrative_area_name: place.area?.[1] ?? null,
        category: place.category,
        address: place.address ?? null,
        location: place.location ?? null,
        coordinate_source: place.location
          ? sourceIdForPlace(place.coordinate_ref, place.key, usage)
          : null,
        lifecycle_status: "open",
        updated_at: RETRIEVED_AT,
      },
      zones,
      rules,
      reality,
      facilities,
      sources: buildSources(register, place, usage),
      evidence,
      media: [],
      disputes: [],
      operator_statements: [],
    };
  });
}

function sourceRegisterDocument(register, counts) {
  return {
    schema: "petaccess-shenzhen-sources/1",
    city_id: CITY,
    generated_by: "tools/datasets/import-shenzhen.mjs",
    pack_retrieval_cutoff: RETRIEVED_AT,
    note:
      "Mirror of the materials pack's own source table (§九 来源清单). `imported:false` means the " +
      "source was read and deliberately not published; see docs/reports/SHENZHEN_IMPORT.md.",
    sources: register.map((entry) => ({
      pack_ref: entry.ref,
      grade: entry.grade,
      imported: entry.imported,
      source_id: entry.imported ? sourceIdFor(entry.ref) : null,
      title: entry.title,
      url: entry.url,
      issued_at: entry.issued_at,
      usage: counts.get(entry.ref) ?? { rules: 0, observations: 0, evidence: 0 },
    })),
  };
}

function usageCounts() {
  const counts = new Map();
  const bump = (ref, field) => {
    const entry = counts.get(ref) ?? { rules: 0, observations: 0, evidence: 0 };
    entry[field] += 1;
    counts.set(ref, entry);
  };
  for (const place of PLACES) {
    for (const rule of place.rules ?? []) bump(rule.source, "rules");
    for (const obs of place.observations ?? []) bump(obs.source, "observations");
    for (const evidence of place.evidence ?? []) bump(evidence.source, "evidence");
  }
  return counts;
}

/**
 * The repository's own Prettier config (printWidth 100, 2 spaces) so the written
 * JSON keeps the style the checked-in fixtures already use. The API does not
 * auto-discover config, hence resolveConfig.
 */
async function formatJson(value, filename) {
  const config = (await prettier.resolveConfig(join(REPO, filename))) ?? {};
  return prettier.format(JSON.stringify(value), { ...config, filepath: join(REPO, filename) });
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
function arg(name) {
  const index = process.argv.indexOf(`--${name}`);
  if (index === -1) return null;
  const next = process.argv[index + 1];
  return next && !next.startsWith("--") ? next : "";
}

const packPath = arg("pack") ?? DEFAULT_PACK;
const skipBuild = process.argv.includes("--no-build");
const checkOnly = process.argv.includes("--check");

const anchorEntities = [];
for (const place of PLACES) {
  anchorEntities.push({ label: `place ${place.key}`, anchor: place.anchor });
  // A zone or facility may inherit the place's passage: naming a whole-park zone
  // is structural, but the existence of the place still has to be in the pack.
  for (const zone of place.zones ?? [])
    anchorEntities.push({ label: `zone ${zone.key}`, anchor: zone.anchor ?? place.anchor });
  for (const facility of place.facilities ?? [])
    anchorEntities.push({
      label: `facility ${facility.key}`,
      anchor: facility.anchor ?? place.anchor,
    });
  for (const rule of place.rules ?? [])
    anchorEntities.push({ label: `rule ${rule.key}`, anchor: rule.anchor });
  for (const obs of place.observations ?? [])
    anchorEntities.push({ label: `observation ${obs.key}`, anchor: obs.anchor });
}
for (const entity of anchorEntities) {
  if (!entity.anchor) throw new Error(`${entity.label} has no pack anchor (fabrication guard)`);
}

const specStats = assertSpecIntegrity(SOURCE_REGISTER, PLACES);
const packText = readPack(packPath);
if (packText == null) {
  console.warn(
    `WARN  pack not found at ${packPath}; source table and anchors cannot be re-verified`,
  );
} else {
  assertPackMatchesRegister(parsePackSourceTable(packText), SOURCE_REGISTER);
  assertAnchors(packText, anchorEntities);
  console.log(
    `pack verified: ${anchorEntities.length} anchors + ${SOURCE_REGISTER.length} source rows`,
  );
}

const candidates = buildCandidates(SOURCE_REGISTER);
const registryPath = join(REPO, "datasets/fixtures/dev-registry.json");
const registerPath = join(REPO, "datasets/registry/shenzhen-source-register.json");

if (checkOnly) {
  console.log(JSON.stringify({ ok: true, check_only: true, spec: specStats }, null, 2));
  process.exit(0);
}

// Merge into the registry the publisher reads; demo candidates stay byte-identical.
const registry = JSON.parse(readFileSync(registryPath, "utf8"));
const otherCandidates = registry.candidates.filter(
  (candidate) => candidate.place?.city_id !== CITY,
);
const nextRegistry = {
  registry_version: registry.registry_version,
  publication_status: registry.publication_status,
  note:
    "demo candidates are FICTIONAL venues for engineering verification only (AGENTS.md: " +
    "Demo 默认虚构场所) and must never be published under publication_status=reviewed. " +
    "Candidates with city_id=shenzhen are REAL venues imported from the Shenzhen materials " +
    "pack by tools/datasets/import-shenzhen.mjs: every rule cites a published source, but no " +
    "human review decision exists, so they are published as development_fixture as well.",
  candidates: [...otherCandidates, ...candidates],
};
mkdirSync(dirname(registryPath), { recursive: true });
writeFileSync(
  registryPath,
  await formatJson(nextRegistry, "datasets/fixtures/dev-registry.json"),
  "utf8",
);

mkdirSync(dirname(registerPath), { recursive: true });
writeFileSync(
  registerPath,
  await formatJson(
    sourceRegisterDocument(SOURCE_REGISTER, usageCounts()),
    "datasets/registry/shenzhen-source-register.json",
  ),
  "utf8",
);

console.log(
  `registry updated: ${otherCandidates.length} demo candidates kept, ${candidates.length} shenzhen candidates written`,
);

if (skipBuild) {
  console.log(JSON.stringify({ ok: true, built: false, spec: specStats }, null, 2));
  process.exit(0);
}

const build = spawnSync(
  process.execPath,
  ["--experimental-strip-types", join(REPO, "tools/dataset-builder/build.mjs")],
  { cwd: REPO, stdio: "inherit" },
);
if (build.status !== 0) {
  throw new Error(`dataset builder failed with exit code ${build.status}; nothing was published`);
}

// Verify what the publisher actually wrote for this city.
const bundle = join(REPO, "datasets/public-data");
const manifest = JSON.parse(readFileSync(join(bundle, "manifest.json"), "utf8"));
const cityIndex = JSON.parse(readFileSync(join(bundle, "cities/index.json"), "utf8"));
const summary = manifest.supported_cities.find((city) => city.city_id === CITY);
if (!summary) throw new Error(`manifest has no ${CITY} entry after the build`);
if (!cityIndex.cities.some((city) => city.city_id === CITY)) {
  throw new Error(`cities/index.json has no ${CITY} entry after the build`);
}
const expectedFiles = [
  "places",
  "zones",
  "rules",
  "reality",
  "facilities",
  "sources",
  "evidence",
  "media",
  "disputes",
  "operator-statements",
  "search-index",
];
for (const name of expectedFiles) {
  const path = join(bundle, "cities", CITY, `${name}.json`);
  if (!existsSync(path)) throw new Error(`builder did not write ${path}`);
}
if (summary.place_count !== specStats.places) {
  throw new Error(
    `published place_count ${summary.place_count} != spec places ${specStats.places}`,
  );
}

// The builder labels every non-demo city with its slug ("shenzhen"). Fixing that
// needs a two-line change in tools/dataset-builder/build.mjs (out of this
// importer's write scope), so it is reported rather than papered over here; the
// gate below still proves the published bundle is internally consistent.
// Integrity gate: every declared file must still hash to what the manifest says.
const mismatched = [];
for (const file of manifest.files) {
  const raw = readFileSync(join(bundle, file.path));
  const digest = createHash("sha256").update(raw).digest("hex");
  if (digest !== file.sha256 || raw.byteLength !== file.bytes) mismatched.push(file.path);
}
if (mismatched.length > 0) {
  throw new Error(`manifest hash mismatch after publication: ${mismatched.join(", ")}`);
}
console.log(
  JSON.stringify(
    {
      ok: true,
      city_id: CITY,
      publication_status: manifest.publication_status,
      counts: {
        places: summary.place_count,
        rules: summary.rule_count,
        reality: summary.reality_count,
        sources: specStats.sources,
        zones: specStats.zones,
        facilities: specStats.facilities,
        evidence: specStats.evidence,
      },
      files: expectedFiles.map((name) => `datasets/public-data/cities/${CITY}/${name}.json`),
    },
    null,
    2,
  ),
);
