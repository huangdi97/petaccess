import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import {
  visitKinds,
  periods,
  origins,
  privateOnly,
  seenAnimals,
} from "../../packages/storage-adapters/src/visit.ts";
export const digest = (s) => createHash("sha256").update(s).digest("hex");
const statuses = ["hold", "approved", "published", "rejected", "resolved", "merged"];
const now = () => new Date().toISOString();
export function ensure(value, message = "内容无效") {
  if (!value) throw Error(message);
}
const text = (s, n = 500) => typeof s === "string" && s.length <= n;
const safe = (s) => text(s) && !/(?:\d{11}|[\w.+-]+@[\w.-]+|\d+栋\d+室|https?:|[<>])/i.test(s);
function validate(p, cities) {
  const c = p.contribution,
    city = cities[c?.city_id];
  const exact = (o, fields) =>
    ensure(
      o && Object.keys(o).sort().join(" ") === fields.split(" ").sort().join(" "),
      "提交包字段不匹配",
    );
  exact(p, "schema submission_id revision dataset terms contribution");
  exact(p.terms, "version accepted_at public_summary");
  exact(c, "place_id place_hint city_id observed_at period items");
  ensure(
    text(p.dataset, 80) &&
      text(p.submission_id, 80) &&
      text(c.city_id, 80) &&
      text(c.place_hint, 130) &&
      text(c.observed_at, 10),
  );
  ensure(c.place_id ? c.place_hint === "" : c.place_id === null);
  ensure(
    p.schema === "petaccess-visit/2" &&
      p.terms?.version === "2026-12-15" &&
      Number.isFinite(Date.parse(p.terms.accepted_at)) &&
      typeof p.terms.public_summary === "boolean",
    "请确认审核用途和版本",
  );
  ensure(
    /^[a-z0-9-]{6,80}$/i.test(p.submission_id) &&
      Number.isSafeInteger(p.revision) &&
      p.revision > 0,
  );
  ensure(
    city?.places &&
      Array.isArray(c.items) &&
      c.items.length &&
      c.items.length <= 12 &&
      new Set(c.items.map((i) => i.id)).size === c.items.length,
  );
  ensure(
    c.place_id
      ? city.places.some((z) => z.place_id === c.place_id)
      : text(c.place_hint, 130) && c.place_hint.trim() && c.items.some((i) => i.kind === "new"),
    "门店无法匹配",
  );
  const day = c.period === periods[6] ? c.observed_at + "-01" : c.observed_at;
  ensure(
    periods.includes(c.period) &&
      /^\d{4}-\d\d-\d\d$/.test(day) &&
      Number.isFinite(Date.parse(day)) &&
      new Date(day).toISOString().slice(0, 10) === day &&
      day <= new Date(Date.now() + 28800000).toISOString().slice(0, 10),
    "请检查到访时间",
  );
  for (const f of c.items) {
    exact(f, "id kind zone_id area answer origin animal target summary source_url allow_summary");
    ensure(
      typeof f.allow_summary === "boolean" &&
        seenAnimals.includes(f.animal) &&
        /^[a-z0-9-]{1,80}$/i.test(f.id) &&
        f.id !== "attachment",
    );
    ensure(f.zone_id === null || (text(f.zone_id, 80) && !!f.zone_id));
    ensure(
      !/(?:1[3-9]\d{9}|[\w.+-]+@[\w.-]+\.\w+|\d{17}[\dX]|\d+栋\d+室)/i.test(
        c.place_hint + f.summary + f.area + f.source_url + f.target,
      ),
      "请移除可能的个人信息",
    );
    if (["sign", "operator", "dispute", "difference", "correction"].includes(f.kind))
      ensure(f.summary?.trim(), "需要说明或核实线索");
    ensure(
      !f.zone_id || city.zones.some((z) => z.zone_id === f.zone_id && z.place_id === c.place_id),
      "分区不属于当前场所",
    );
    ensure(
      text(f.id, 80) &&
        f.id &&
        text(f.area, 80) &&
        text(f.target, 140) &&
        text(f.animal, 50) &&
        text(f.summary, 800) &&
        text(f.source_url, 400) &&
        (!f.source_url || /^https:\/\/[\w.-]+(?:\/[^\s]*)?$/.test(f.source_url)),
    );
    ensure(
      origins.includes(f.origin) &&
        visitKinds.find((k) => k.key === f.kind)?.choices.includes(f.answer),
      "未识别的事实类型",
    );
    ensure(!f.allow_summary || (p.terms.public_summary && !privateOnly(f)), "此内容只能私密处理");
    if (f.kind === "check")
      ensure(
        city.rules.some((r) => r.place_id === c.place_id && r.id === f.target),
        "请核对原规则",
      );
  }
}
export function openRegistry(file, cities) {
  const db = new DatabaseSync(file);
  db.exec("PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON;");
  const version = db.prepare("PRAGMA user_version").get().user_version;
  ensure(version <= 1, "不支持的收件库版本");
  if (!version) db.exec(readFileSync(new URL("./001-inbox.sql", import.meta.url), "utf8"));
  const read = (id) => db.prepare("SELECT * FROM reports WHERE id=?").get(id);
  const all = () =>
    db
      .prepare("SELECT data FROM reports ORDER BY rowid DESC")
      .all()
      .map((r) => JSON.parse(r.data));
  function commit(r, owner, event, actor, detail = {}) {
    r.updated = now();
    db.exec("BEGIN IMMEDIATE");
    try {
      db.prepare(
        "INSERT INTO reports VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data",
      ).run(r.id, owner, JSON.stringify(r));
      db.prepare("INSERT INTO audit(at,report_id,event,actor,detail) VALUES(?,?,?,?,?)").run(
        r.updated,
        r.id,
        event,
        actor,
        JSON.stringify(detail),
      );
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  function receipt(r) {
    return {
      id: r.id,
      revision: r.revision,
      updated: r.updated,
      items: r.results.map(({ id, kind, status, reason, version }) => ({
        id,
        kind,
        status,
        reason,
        version,
      })),
    };
  }
  function access(id, key) {
    const row = read(id);
    ensure(row && row.owner === digest(key), "凭据无效");
    return JSON.parse(row.data);
  }
  function receive(p, key, picture = null) {
    ensure(typeof key === "string" && /^[a-f0-9]{64}$/.test(key), "需要私密回执凭据");
    validate(p, cities);
    const id = p.submission_id,
      old = read(id) ? access(id, key) : null;
    const fp = digest(
      JSON.stringify([
        p.contribution,
        p.terms.version,
        p.terms.public_summary,
        p.dataset,
        picture?.hash,
      ]),
    );
    if (old) {
      if (old.revision === p.revision) {
        ensure(old.hash === fp, "版本冲突，请另存修订");
        return receipt(old);
      }
      ensure(
        p.revision > old.revision &&
          old.results.every((x) => x.status !== "withdrawn" && x.status !== "published"),
        "已发布或已撤回，需另交更正",
      );
    }
    const city = cities[p.contribution.city_id];
    const r = {
      id,
      revision: p.revision,
      hash: fp,
      packet: p,
      picture,
      received: now(),
      place:
        city.places.find((z) => z.place_id === p.contribution.place_id)?.display_name ||
        p.contribution.place_hint,
      results: p.contribution.items.map((i) => ({
        id: i.id,
        kind: i.kind,
        status: "received",
        reason: "等待人工核对",
        zone:
          city.zones.find((z) => z.zone_id === i.zone_id)?.display_name || i.area || "分区未确认",
      })),
    };
    if (picture)
      r.results.push({
        id: "attachment",
        kind: "photo",
        status: "received",
        reason: "仅审核，不公开",
      });
    commit(r, digest(key), "receive", "submitter", {
      revision: p.revision,
      hash: fp,
      terms: p.terms,
    });
    return receipt(r);
  }
  function review({
    id,
    revision,
    item,
    status,
    reviewer,
    reason,
    summary,
    source,
    confirmed,
    mergeInto,
  }) {
    const row = read(id);
    ensure(row);
    const r = JSON.parse(row.data);
    const k = r.results.findIndex((x) => x.id === item);
    const x = r.results[k],
      f = r.packet.contribution.items[k];
    ensure(x && revision === r.revision && x.status !== "withdrawn", "回执已更新，请刷新");
    ensure(
      statuses.includes(status) &&
        text(reviewer, 60) &&
        reviewer.trim() &&
        text(reason, 300) &&
        reason.trim(),
      "请署名并说明理由",
    );
    if (x.kind === "photo") {
      ensure(
        r.picture && ["hold", "rejected", "resolved"].includes(status),
        "照片仅可待补、退回或完成核对",
      );
      if (status !== "hold") r.picture = null;
    }
    if (status === "merged") {
      const target = read(mergeInto);
      ensure(target && id !== mergeInto && f, "请指定另一份来件");
      const other = JSON.parse(target.data);
      ensure(
        other.packet.contribution.place_id &&
          other.packet.contribution.place_id === r.packet.contribution.place_id &&
          other.results.some(
            (z) => z.kind === x.kind && !["merged", "withdrawn", "rejected"].includes(z.status),
          ),
        "需要同店同类型的有效记录",
      );
      x.mergedInto = mergeInto;
    } else delete x.mergedInto;
    if (status === "published") {
      ensure(
        f &&
          x.status === "approved" &&
          confirmed === true &&
          r.packet.contribution.place_id &&
          f.allow_summary === true &&
          ["presence", "staff", "experience", "facility"].includes(f.kind),
        "需先核准且仅可发布有授权的现场或设施摘要",
      );
      ensure(
        safe(summary) && summary.trim() && safe(source) && source.trim(),
        "请填写脱敏摘要与核实依据，不能包含个人信息",
      );
      x.summary = summary;
      x.source = source;
      x.version = randomUUID().slice(0, 8);
      x.published = now();
    } else {
      delete x.summary;
      delete x.version;
      delete x.source;
    }
    x.status = status;
    x.reason = reason;
    commit(r, row.owner, status, reviewer, {
      item,
      revision,
      reason,
      mergeInto: x.mergedInto,
      version: x.version,
      hash: x.summary ? digest(x.summary) : null,
    });
    return receipt(r);
  }
  function withdraw(id, key) {
    const r = access(id, key);
    if (r.results.every((x) => x.status === "withdrawn")) return receipt(r);
    r.picture = null;
    r.packet.contribution = { items: [], place_hint: "", place_id: null };
    r.place = "已撤回";
    r.results = r.results.map((x) => ({
      id: x.id,
      kind: x.kind,
      status: "withdrawn",
      reason: "本机收件端已停止展示并清除投稿正文",
    }));
    commit(r, digest(key), "withdraw", "submitter");
    return receipt(r);
  }
  function feed(place) {
    return all()
      .filter((r) => r.packet.contribution.place_id === place)
      .flatMap((r) =>
        r.results
          .filter((i) => i.status === "published")
          .map((i) => ({
            kind: i.kind,
            summary: i.summary,
            source: i.source,
            day: r.packet.contribution.observed_at,
            period: r.packet.contribution.period,
            version: i.version,
            published: i.published,
          })),
      );
  }
  return {
    receive,
    review,
    withdraw,
    feed,
    read: (id, key) => receipt(access(id, key)),
    all,
    receipt,
    history: (id) => db.prepare("SELECT * FROM audit WHERE report_id=? ORDER BY seq").all(id),
    close: () => db.close(),
  };
}
