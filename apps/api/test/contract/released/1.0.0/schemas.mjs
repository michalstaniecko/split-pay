// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/account.ts
import { z } from "zod";
var DELETED_USER_NAMES = {
  pl: "Usuni\u0119te konto",
  en: "Deleted user"
};
function deletedUserName(locale) {
  const language = locale.split("-")[0] ?? locale;
  return language in DELETED_USER_NAMES ? DELETED_USER_NAMES[language] : DELETED_USER_NAMES.en;
}
function memberName(member, locale) {
  return member.displayName ?? deletedUserName(locale);
}
var AccountDeletion = z.object({ removeName: z.boolean().default(false) });

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/app-config.ts
import { z as z4 } from "zod";

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/app-notice.ts
import { z as z3 } from "zod";

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/app-version.ts
import { z as z2 } from "zod";
var AppVersion = z2.string().trim().regex(/^(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})$/, "expected MAJOR.MINOR.PATCH").brand();
function parseAppVersion(value) {
  const parsed = AppVersion.safeParse(value);
  return parsed.success ? parsed.data : null;
}
var parts = (version) => version.split(".").map(Number);
function compareVersions(a, b) {
  const [aParts, bParts] = [parts(a), parts(b)];
  for (let i = 0; i < aParts.length; i += 1) {
    const difference = aParts[i] - bParts[i];
    if (difference !== 0) return difference;
  }
  return 0;
}
var APP_PLATFORMS = ["ios", "android", "web"];
var isAppPlatform = (value) => APP_PLATFORMS.includes(value);
function clientVersionOf(platform, version) {
  const parsedVersion = parseAppVersion(version ?? "");
  const trimmedPlatform = platform?.trim() ?? "";
  if (!parsedVersion || !isAppPlatform(trimmedPlatform)) return { kind: "current" };
  return { kind: "app", platform: trimmedPlatform, version: parsedVersion };
}
var MinSupported = z2.object({ ios: AppVersion, android: AppVersion });
function requiresUpdate(client, minSupported) {
  if (client.kind === "current" || client.platform === "web") return false;
  return compareVersions(client.version, minSupported[client.platform]) < 0;
}

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/app-notice.ts
var NoticeCopy = z3.object({
  title: z3.string().trim().min(1),
  body: z3.string().trim().min(1),
  actionLabel: z3.string().trim().min(1).optional()
});
var NoticePresentation = z3.enum(["banner", "modal"]).catch("banner");
var NoticeAction = z3.union([z3.literal("store"), z3.object({ url: z3.url({ protocol: /^https?$/ }) })]);
var AppNotice = z3.object({
  id: z3.uuid(),
  maxVersion: AppVersion,
  minVersion: AppVersion.optional(),
  platforms: z3.array(z3.enum(["ios", "android"])),
  startsAt: z3.iso.datetime({ offset: true }).optional(),
  endsAt: z3.iso.datetime({ offset: true }).optional(),
  presentation: NoticePresentation,
  dismissible: z3.boolean(),
  action: NoticeAction.optional(),
  text: z3.object({ en: NoticeCopy, pl: NoticeCopy.optional() })
});
var AppNotices = z3.array(z3.unknown()).transform(
  (items) => items.flatMap((item) => {
    const notice = AppNotice.safeParse(item);
    return notice.success ? [notice.data] : [];
  })
);
function noticeAppliesTo(notice, client, now) {
  if (client.kind === "current" || client.platform === "web") return false;
  if (!notice.platforms.includes(client.platform)) return false;
  if (compareVersions(client.version, notice.maxVersion) > 0) return false;
  if (notice.minVersion && compareVersions(client.version, notice.minVersion) < 0) return false;
  if (notice.startsAt && now.getTime() < Date.parse(notice.startsAt)) return false;
  if (notice.endsAt && now.getTime() >= Date.parse(notice.endsAt)) return false;
  return true;
}

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/app-config.ts
var AppConfig = z4.object({
  minSupported: MinSupported,
  notices: AppNotices
});

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/entitlements.ts
import { z as z5 } from "zod";
var Entitlement = z5.enum(["ad_free"]);
var EntitlementSource = z5.enum(["admin", "purchase"]);
function isGrantActive(grant, now) {
  return grant.expiresAt === null || new Date(grant.expiresAt).getTime() > now.getTime();
}
function activeEntitlements(grants, now) {
  const active = /* @__PURE__ */ new Set();
  for (const grant of grants) {
    if (isGrantActive(grant, now)) active.add(grant.entitlement);
  }
  return [...active].sort();
}
function hasEntitlement(entitlements, entitlement) {
  return entitlements.includes(entitlement);
}
var AdFreeGrantRequest = z5.object({
  email: z5.string().trim().pipe(z5.email()),
  expiresAt: z5.iso.datetime().nullable().default(null)
});

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/ads.ts
function shouldShowAds({
  buildEnabled,
  flags,
  viewer
}) {
  if (!buildEnabled || !flags.ads) return false;
  if (viewer.kind === "without-account") return true;
  return viewer.entitlements !== void 0 && !hasEntitlement(viewer.entitlements, "ad_free");
}

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/attendance.ts
import { z as z8 } from "zod";

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/model.ts
import { z as z7 } from "zod";

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/money.ts
import { z as z6 } from "zod";
var MinorAmount = z6.number().int().refine(Number.isSafeInteger, "Amount out of safe integer range");
var PositiveMinorAmount = MinorAmount.refine((n) => n > 0, "Amount must be positive");
var CurrencyCode = z6.string().regex(/^[A-Z]{3}$/, "ISO 4217 currency code");
var ExchangeRate = z6.string().regex(/^\d{1,9}(\.\d{1,10})?$/, 'Rate must be a decimal string, e.g. "4.2715"').refine((s) => /[1-9]/.test(s), "Rate must be positive");
function isUnitRate(rate) {
  return /^0*1(\.0+)?$/.test(rate);
}
function minorUnitDigits(currency) {
  return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
}
var compareIds = (a, b) => a < b ? -1 : a > b ? 1 : 0;
function divRoundHalfAwayFromZero(numerator, denominator) {
  const negative = numerator < 0n !== denominator < 0n;
  const n = numerator < 0n ? -numerator : numerator;
  const d = denominator < 0n ? -denominator : denominator;
  const q = (2n * n + d) / (2n * d);
  return negative ? -q : q;
}
function toSafeNumber(value) {
  const n = Number(value);
  if (!Number.isSafeInteger(n)) throw new RangeError("Result out of safe integer range");
  return n;
}
function convert(amount, rate, from, to) {
  if (from === to) {
    if (!isUnitRate(rate)) throw new RangeError("Rate for the same currency must be 1");
    return amount;
  }
  ExchangeRate.parse(rate);
  const [intPart, fracPart = ""] = rate.split(".");
  const rateScaled = BigInt(`${intPart}${fracPart}`);
  const digitShift = minorUnitDigits(to) - minorUnitDigits(from);
  let numerator = BigInt(amount) * rateScaled;
  let denominator = 10n ** BigInt(fracPart.length);
  if (digitShift >= 0) numerator *= 10n ** BigInt(digitShift);
  else denominator *= 10n ** BigInt(-digitShift);
  return toSafeNumber(divRoundHalfAwayFromZero(numerator, denominator));
}
function allocate(total, shares) {
  if (!Number.isSafeInteger(total)) throw new RangeError("Amount must be a safe integer");
  if (shares.length === 0) throw new RangeError("No members to split between");
  if (new Set(shares.map((s) => s.memberId)).size !== shares.length) {
    throw new RangeError("Duplicate memberId");
  }
  for (const s of shares) {
    if (!Number.isSafeInteger(s.weight) || s.weight < 0) {
      throw new RangeError(`Weight must be a non-negative integer (${s.memberId})`);
    }
  }
  const weightSum = shares.reduce((acc, s) => acc + BigInt(s.weight), 0n);
  if (weightSum === 0n) throw new RangeError("Sum of weights must be positive");
  const sign = total < 0 ? -1n : 1n;
  const abs = BigInt(Math.abs(total));
  const parts2 = [...shares].sort((a, b) => compareIds(a.memberId, b.memberId)).map((s) => {
    const product = abs * BigInt(s.weight);
    return { memberId: s.memberId, amount: product / weightSum, rest: product % weightSum };
  });
  let remainder = abs - parts2.reduce((acc, p) => acc + p.amount, 0n);
  const order = parts2.map((p, index) => ({ index, rest: p.rest })).sort((a, b) => a.rest === b.rest ? a.index - b.index : a.rest > b.rest ? -1 : 1);
  for (const { index } of order) {
    if (remainder === 0n) break;
    parts2[index].amount += 1n;
    remainder -= 1n;
  }
  return parts2.map((p) => ({ memberId: p.memberId, amount: toSafeNumber(sign * p.amount) || 0 }));
}
function splitEvenly(total, memberIds) {
  return allocate(
    total,
    memberIds.map((memberId) => ({ memberId, weight: 1 }))
  );
}
function convertAllocations(allocations, rate, from, to) {
  if (from === to) return allocations.map((a) => ({ ...a }));
  const total = allocations.reduce((acc, a) => acc + a.amount, 0);
  if (allocations.some((a) => Math.sign(a.amount) * Math.sign(total) < 0)) {
    throw new RangeError("Allocations must all have the same sign");
  }
  if (total === 0) return allocations.map((a) => ({ memberId: a.memberId, amount: 0 }));
  return allocate(
    convert(total, rate, from, to),
    allocations.map((a) => ({ memberId: a.memberId, weight: Math.abs(a.amount) }))
  );
}

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/redaction.ts
var REDACTED_TEXT = "\u2014";
function isRedacted(text) {
  return text === REDACTED_TEXT;
}

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/model.ts
var Id = z7.uuid();
var typedText = (field2) => field2.refine((text) => !isRedacted(text), "Reserved for redacted content");
var LocalDate = z7.iso.date();
function nextDay(date) {
  const d = /* @__PURE__ */ new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
var AttendanceRange = z7.object({ from: LocalDate, to: LocalDate }).refine((a) => a.from <= a.to, "Attendance starts after it ends");
var Attendance = z7.array(AttendanceRange).min(1, "Attendance needs at least one range").superRefine((ranges, ctx) => {
  for (let i = 1; i < ranges.length; i++) {
    if (ranges[i].from <= nextDay(ranges[i - 1].to)) {
      ctx.addIssue({
        code: "custom",
        path: [i],
        message: "Attendance ranges must be sorted, without overlapping or touching ranges"
      });
    }
  }
});
function normalizeAttendance(ranges) {
  const sorted = [...ranges].sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : 0);
  const result = [];
  for (const range of sorted) {
    const last = result.at(-1);
    if (last && range.from <= nextDay(last.to)) {
      if (range.to > last.to) last.to = range.to;
    } else {
      result.push({ from: range.from, to: range.to });
    }
  }
  return result;
}
var MemberName = z7.string().trim().min(1).max(60);
var NewMemberName = typedText(MemberName);
var Member = z7.object({
  id: Id,
  groupId: Id,
  /**
   * `null` = the name was removed when its user deleted their account
   * (ADR-0019): a marker each viewer shows as "Deleted user" in their own
   * language (`memberName`). Renaming replaces it with text.
   */
  displayName: MemberName.nullable(),
  /** `null` = member without account. */
  userId: Id.nullable(),
  attendance: Attendance.nullable()
});
var NewMember = Member.pick({ id: true }).extend({
  displayName: NewMemberName,
  attendance: Attendance.nullable().optional()
});
var MemberRename = z7.object({ displayName: NewMemberName });
function canRenameMember(member, userId) {
  return member.userId === null || member.userId === userId;
}
var GroupFields = z7.object({
  id: Id,
  name: z7.string().trim().min(1).max(80),
  emoji: z7.string().min(1).max(16),
  color: z7.string().regex(/^#[0-9A-Fa-f]{6}$/),
  baseCurrency: CurrencyCode,
  /** Date range — a group with dates is a trip. */
  startDate: LocalDate.nullable(),
  endDate: LocalDate.nullable(),
  simplifyDebts: z7.boolean(),
  archivedAt: z7.iso.datetime().nullable()
});
function checkGroupDates(g, ctx) {
  if (g.startDate === null !== (g.endDate === null)) {
    ctx.addIssue({ code: "custom", path: [g.startDate === null ? "startDate" : "endDate"], message: "Provide both dates or neither" });
  } else if (g.startDate !== null && g.endDate !== null && g.startDate > g.endDate) {
    ctx.addIssue({ code: "custom", path: ["endDate"], message: "Start date after end date" });
  }
}
var Group = GroupFields.superRefine(checkGroupDates);
var NewGroup = GroupFields.pick({
  id: true,
  name: true,
  emoji: true,
  color: true,
  baseCurrency: true,
  startDate: true,
  endDate: true
}).extend({ name: typedText(GroupFields.shape.name) }).superRefine(checkGroupDates);
var Category = z7.enum([
  "groceries",
  "food",
  "transport",
  "fuel",
  "accommodation",
  "alcohol",
  "entertainment",
  "other"
]);
var uniqueIds = (ids) => new Set(ids).size === ids.length;
var MemberAmount = z7.object({ memberId: Id, amount: PositiveMinorAmount });
var Split = z7.discriminatedUnion("mode", [
  /** Equally between the selected members. */
  z7.object({
    mode: z7.literal("equal"),
    memberIds: z7.array(Id).min(1).refine(uniqueIds, "Duplicate member")
  }),
  /** Exact amounts — must add up to the entry amount. */
  z7.object({
    mode: z7.literal("exact"),
    amounts: z7.array(MemberAmount).min(1).refine((xs) => uniqueIds(xs.map((x) => x.memberId)), "Duplicate member")
  }),
  /** Shares / weights, e.g. 2:1:1. */
  z7.object({
    mode: z7.literal("shares"),
    weights: z7.array(z7.object({ memberId: Id, weight: z7.number().int().min(1).max(1e3) })).min(1).refine((xs) => uniqueIds(xs.map((x) => x.memberId)), "Duplicate member")
  }),
  /**
   * Common + personal: personal items go entirely to the given members, the
   * rest is split equally between `commonMemberIds`.
   */
  z7.object({
    mode: z7.literal("commonPlusPersonal"),
    commonMemberIds: z7.array(Id).refine(uniqueIds, "Duplicate member"),
    personal: z7.array(MemberAmount).min(1)
  })
]);
var EntryMeta = {
  id: Id,
  groupId: Id,
  /** Version number for conflict detection during sync (ADR-0005). */
  version: z7.number().int().min(1),
  /** User who created the entry — only they may edit it offline. */
  createdBy: Id,
  /**
   * The member who added the entry ("added by", ADR-0019): survives account
   * deletion and shows that member's current name. `null` only when unknown
   * (entries whose author's account was gone before this was recorded).
   */
  createdByMember: Id.nullable(),
  createdAt: z7.iso.datetime(),
  updatedAt: z7.iso.datetime(),
  deletedAt: z7.iso.datetime().nullable()
};
var MoneyFields = {
  date: LocalDate,
  /** Amount in the entry currency, always positive — direction follows from the entry kind. */
  amount: PositiveMinorAmount,
  currency: CurrencyCode,
  /** Frozen rate: units of the group's base currency per 1 unit of `currency`. */
  rateToBase: ExchangeRate
};
var EntryTitle = z7.string().trim().min(1).max(120);
var SplitFields = {
  title: EntryTitle,
  category: Category,
  split: Split,
  receiptPhotoId: Id.nullable()
};
var holdersField = z7.array(MemberAmount).min(1).refine((xs) => uniqueIds(xs.map((x) => x.memberId)), "Duplicate member");
var Expense = z7.object({
  kind: z7.literal("expense"),
  ...EntryMeta,
  ...MoneyFields,
  ...SplitFields,
  payers: holdersField
});
var Income = z7.object({
  kind: z7.literal("income"),
  ...EntryMeta,
  ...MoneyFields,
  ...SplitFields,
  recipients: holdersField
});
var SettlementFields = z7.object({
  kind: z7.literal("settlement"),
  ...EntryMeta,
  ...MoneyFields,
  from: Id,
  to: Id,
  /**
   * Linked settlement (GLOSSARY, ADR-0025): the expense `from` paid back
   * (part of) their share of, or `null`. Ledger, settle-up and stats ignore
   * it; `paidBackStatus` reads it. Optional on input, so settlements from
   * before it existed stay valid.
   */
  expenseId: Id.nullable().default(null)
});
var Settlement = SettlementFields.refine((s) => s.from !== s.to, "Settlement to oneself");
var sumAmounts = (xs) => xs.reduce((acc, x) => acc + x.amount, 0);
function checkSplitAgainstAmount(split, amount, ctx) {
  if (split.mode === "exact" && sumAmounts(split.amounts) !== amount) {
    ctx.addIssue({ code: "custom", path: ["split"], message: "Split amounts do not add up to the entry amount" });
  }
  if (split.mode === "commonPlusPersonal") {
    const personal = sumAmounts(split.personal);
    if (personal > amount) {
      ctx.addIssue({ code: "custom", path: ["split"], message: "Personal items exceed the entry amount" });
    } else if (personal < amount && split.commonMemberIds.length === 0) {
      ctx.addIssue({ code: "custom", path: ["split"], message: "No members to split the common part between" });
    }
  }
}
var Entry = z7.discriminatedUnion("kind", [Expense, Income, Settlement]).superRefine((entry, ctx) => {
  if (entry.kind === "settlement") return;
  const holders = entry.kind === "expense" ? entry.payers : entry.recipients;
  if (sumAmounts(holders) !== entry.amount) {
    ctx.addIssue({
      code: "custom",
      path: [entry.kind === "expense" ? "payers" : "recipients"],
      message: "Payer amounts do not add up to the entry amount"
    });
  }
  checkSplitAgainstAmount(entry.split, entry.amount, ctx);
});
var serverOwned = {
  groupId: true,
  version: true,
  createdBy: true,
  createdByMember: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
};
var NewEntry = z7.discriminatedUnion("kind", [
  Expense.omit(serverOwned).extend({ title: typedText(EntryTitle) }),
  Income.omit(serverOwned).extend({ title: typedText(EntryTitle) }),
  SettlementFields.omit(serverOwned)
]);
function entryFromNew(input, meta) {
  return Entry.safeParse({
    ...input,
    groupId: meta.groupId,
    version: 1,
    createdBy: meta.createdBy,
    createdByMember: meta.createdByMember,
    createdAt: meta.now,
    updatedAt: meta.now,
    deletedAt: null
  });
}
function referencedMemberIds(entry) {
  if (entry.kind === "settlement") return /* @__PURE__ */ new Set([entry.from, entry.to]);
  const holders = entry.kind === "expense" ? entry.payers : entry.recipients;
  const ids = holders.map((h) => h.memberId);
  const split = entry.split;
  switch (split.mode) {
    case "equal":
      ids.push(...split.memberIds);
      break;
    case "exact":
      ids.push(...split.amounts.map((a) => a.memberId));
      break;
    case "shares":
      ids.push(...split.weights.map((w) => w.memberId));
      break;
    case "commonPlusPersonal":
      ids.push(...split.commonMemberIds, ...split.personal.map((p) => p.memberId));
      break;
  }
  return new Set(ids);
}
var NewQuickBill = z7.object({
  groupId: Id,
  expenseId: Id,
  /** Group name and expense title. */
  title: typedText(z7.string().trim().min(1).max(80)),
  amount: PositiveMinorAmount,
  /** The new group's base currency, also the expense currency. */
  currency: CurrencyCode,
  /** The caller's today. */
  date: LocalDate,
  color: GroupFields.shape.color,
  /** "Z kim": the others, as members without an account. */
  people: z7.array(NewMember.pick({ id: true, displayName: true })).min(1).max(50)
}).refine((q) => uniqueIds([q.groupId, q.expenseId, ...q.people.map((p) => p.id)]), "Duplicate id");
var QUICK_BILL_EMOJI = "\u{1F9FE}";
function validateEntryInGroup(entry, group, members) {
  const errors = [];
  if (entry.groupId !== group.id) errors.push("Entry belongs to another group");
  if (group.archivedAt !== null) errors.push("Group is archived");
  if (entry.currency === group.baseCurrency && !isUnitRate(entry.rateToBase)) {
    errors.push("Rate for the base currency must be 1");
  }
  const known = new Set(members.filter((m) => m.groupId === group.id).map((m) => m.id));
  for (const id of referencedMemberIds(entry)) {
    if (!known.has(id)) errors.push(`Unknown member: ${id}`);
  }
  return errors;
}

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/split.ts
function resolveSplit(split, amount) {
  switch (split.mode) {
    case "equal":
      return splitEvenly(amount, split.memberIds);
    case "exact":
      return assertSum(mergeAllocations(split.amounts), amount);
    case "shares":
      return allocate(amount, split.weights);
    case "commonPlusPersonal": {
      const personal = mergeAllocations(split.personal);
      const common = amount - personal.reduce((acc, p) => acc + p.amount, 0);
      if (common < 0) throw new RangeError("Personal items exceed the entry amount");
      const shared = common === 0 ? [] : splitEvenly(common, split.commonMemberIds);
      return mergeAllocations([...personal, ...shared]);
    }
  }
}
function mergeAllocations(allocations) {
  const byMember = /* @__PURE__ */ new Map();
  for (const a of allocations) byMember.set(a.memberId, (byMember.get(a.memberId) ?? 0) + a.amount);
  return [...byMember.entries()].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([memberId, amount]) => ({ memberId, amount }));
}
function assertSum(allocations, amount) {
  const sum = allocations.reduce((acc, a) => acc + a.amount, 0);
  if (sum !== amount) throw new RangeError("Split amounts do not add up to the entry amount");
  return allocations;
}
function isPresentOn(member, date) {
  return member.attendance === null || member.attendance.some((r) => r.from <= date && date <= r.to);
}
function defaultParticipants(members, date) {
  return members.filter((m) => isPresentOn(m, date)).map((m) => m.id);
}

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/attendance.ts
function tripDays({ startDate, endDate }) {
  if (startDate === null || endDate === null) return [];
  const days = [];
  for (let day = startDate; day <= endDate; day = nextDay(day)) days.push(day);
  return days;
}
function presentDays(attendance, trip) {
  const days = tripDays(trip);
  if (attendance === null) return days;
  return days.filter((day) => attendance.some((r) => r.from <= day && day <= r.to));
}
function attendanceFromDays(days, trip) {
  const all = tripDays(trip);
  const ticked = new Set(days);
  const present = all.filter((day) => ticked.has(day));
  if (present.length === all.length && all.length > 0) return null;
  return normalizeAttendance(present.map((day) => ({ from: day, to: day })));
}
function participantsOnDateChange(members, selected, previousDate, nextDate) {
  const previous = new Set(defaultParticipants(members, previousDate));
  const untouched = selected.length === previous.size && selected.every((id) => previous.has(id));
  return untouched ? defaultParticipants(members, nextDate) : [...selected];
}
var MemberAttendanceUpdate = z8.object({ attendance: Attendance.nullable() });

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/category.ts
var CATEGORY_KEYWORDS = {
  pl: {
    alcohol: ["piw", "wino", "wina", "win ", "wodk", "whisk", "alkohol", "drink", "prosecc", "szampan", "nalewk"],
    fuel: ["paliw", "benzyn", "tankow", "diesel", "ropa", "orlen", "lpg", "gaz do auta"],
    accommodation: ["nocleg", "hotel", "hostel", "apartament", "airbnb", "booking", "kwater", "pensjonat", "domek", "kemping", "camping"],
    groceries: ["zakup", "biedronk", "lidl", "zabk", "kaufland", "auchan", "carrefour", "netto", "dino", "spozyw", "sklep"],
    food: ["pizz", "obiad", "kolacj", "sniadani", "lunch", "restaurac", "kebab", "burger", "sushi", "lody", "kawa", "kawy", "kawe", "jedzeni", "pierog", "zapiekank", "frytk", "gofr", "ryb"],
    entertainment: ["kino", "kina", "teatr", "koncert", "muzeum", "bilety do", "kajak", "rejs", "basen", "wypozyczal", "aquapark", "kregiel", "bilard", "escape", "park rozrywki", "wstep"],
    transport: ["pociag", "autobus", "bus", "taksowk", "taxi", "uber", "bolt", "parking", "autostrad", "prom", "lot ", "samolot", "metro", "tramwaj", "przejazd", "wynajem auta", "myto"]
  },
  en: {
    alcohol: ["beer", "wine", "vodka", "whisk", "alcohol", "drinks", "cocktail", "pub "],
    fuel: ["fuel", "petrol", "gas station", "gasoline", "diesel"],
    accommodation: ["hotel", "hostel", "apartment", "airbnb", "booking", "accommodation", "cabin", "campsite", "rent "],
    groceries: ["groceries", "grocery", "supermarket", "shopping", "market", "tesco", "aldi"],
    food: ["pizza", "dinner", "lunch", "breakfast", "restaurant", "burger", "sushi", "ice cream", "coffee", "food", "snack", "takeaway"],
    entertainment: ["cinema", "movie", "theatre", "theater", "concert", "museum", "tickets for", "kayak", "cruise", "pool", "bowling", "tour"],
    transport: ["train", "bus", "taxi", "uber", "bolt ", "parking", "toll ", "ferry", "flight", "plane", "subway", "tram", "car rental"]
  }
};
var PRIORITY = ["alcohol", "fuel", "accommodation", "groceries", "food", "entertainment", "transport"];
function normalize(text) {
  const plain = text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/ł/g, "l").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  return ` ${plain} `;
}
function suggestCategory(title) {
  const text = normalize(title);
  if (text.trim() === "") return "other";
  for (const category of PRIORITY) {
    for (const keywords of Object.values(CATEGORY_KEYWORDS)) {
      if (keywords[category]?.some((keyword) => text.includes(` ${keyword}`))) return category;
    }
  }
  return "other";
}

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/entry-defaults.ts
function defaultEntryDate(today, group) {
  if (group.startDate === null || group.endDate === null) return today;
  if (today < group.startDate) return group.startDate;
  if (today > group.endDate) return group.endDate;
  return today;
}
function equalExpenseDefaults(input) {
  const present = defaultParticipants(input.members, input.date);
  const title = input.title.trim();
  return {
    kind: "expense",
    id: input.id,
    date: input.date,
    title,
    amount: input.amount,
    currency: input.currency,
    rateToBase: "1",
    category: input.category ?? suggestCategory(title),
    receiptPhotoId: null,
    payers: [{ memberId: input.payerMemberId, amount: input.amount }],
    split: { mode: "equal", memberIds: present.length > 0 ? present : input.members.map((m) => m.id) }
  };
}

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/entry-edit.ts
import { z as z9 } from "zod";
var EntryUpdate = z9.object({
  /** The version the edit was based on. */
  baseVersion: z9.number().int().min(1),
  /** The whole entry as entered; its `id` must be the edited entry's. */
  entry: NewEntry
});
var EntryVersionCheck = z9.object({
  baseVersion: z9.coerce.number().int().min(1)
});
function entryFromEdit(current, input, now) {
  if (input.id !== current.id) {
    return Entry.safeParse({ ...input, id: null });
  }
  return Entry.safeParse({
    ...input,
    groupId: current.groupId,
    version: current.version + 1,
    createdBy: current.createdBy,
    createdByMember: current.createdByMember,
    createdAt: current.createdAt,
    updatedAt: now,
    deletedAt: current.deletedAt
  });
}
function toNewEntry(entry) {
  const {
    groupId: _g,
    version: _v,
    createdBy: _c,
    createdByMember: _cm,
    createdAt: _ca,
    updatedAt: _u,
    deletedAt: _d,
    ...rest
  } = entry;
  return rest;
}
var isEdited = (entry) => entry.version > 1;

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/error-report.ts
var EMAIL = /[^\s@<>"'`(),;:/[\]]+@[^\s@<>"'`(),;:/[\]]+\.[a-z]{2,}/gi;
var URL_IN_TEXT = /[a-z][a-z0-9+.-]*:\/\/[^\s"'`<>]+/gi;
var TOKEN_SEGMENT = /(^|\/)(links|og|g)\/(?![:[])[^/?#\s]+/g;
var KEPT_HEADERS = /* @__PURE__ */ new Set(["accept", "content-length", "content-type", "user-agent"]);
var KEPT_BREADCRUMB_DATA = /* @__PURE__ */ new Set(["method", "status_code", "url", "from", "to"]);
var KEPT_CONTEXTS = /* @__PURE__ */ new Set(["app", "culture", "device", "os", "runtime", "trace"]);
function scrubUrl(url) {
  const path = url.replace(/[?#].*$/s, "");
  return path.replace(TOKEN_SEGMENT, "$1$2/[token]").replace(EMAIL, "[email]");
}
function scrubText(text) {
  return text.replace(URL_IN_TEXT, (url) => scrubUrl(url)).replace(TOKEN_SEGMENT, "$1$2/[token]").replace(EMAIL, "[email]");
}
function scrubDeep(value) {
  if (typeof value === "string") return scrubText(value);
  if (Array.isArray(value)) return value.map(scrubDeep);
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, scrubDeep(inner)]));
  }
  return value;
}
function defined(source) {
  return Object.fromEntries(Object.entries(source).filter(([, value]) => value !== void 0));
}
function scrubRequest(request) {
  const headers = request.headers ? Object.fromEntries(
    Object.entries(request.headers).filter(([name]) => KEPT_HEADERS.has(name.toLowerCase())).map(([name, value]) => [name, scrubText(String(value))])
  ) : void 0;
  return defined({
    method: request.method,
    url: request.url === void 0 ? void 0 : scrubUrl(request.url),
    headers
  });
}
function scrubBreadcrumb(crumb) {
  const data = crumb.data ? Object.fromEntries(
    Object.entries(crumb.data).filter(([key]) => KEPT_BREADCRUMB_DATA.has(key)).map(([key, value]) => [key, typeof value === "string" ? scrubUrl(value) : value])
  ) : void 0;
  return defined({
    type: crumb.type,
    category: crumb.category,
    level: crumb.level,
    timestamp: crumb.timestamp,
    data: data && Object.keys(data).length > 0 ? data : void 0
  });
}
function scrubFrame({ vars: _vars, ...frame }) {
  return defined({
    ...frame,
    context_line: frame.context_line === void 0 ? void 0 : scrubText(frame.context_line),
    pre_context: frame.pre_context?.map(scrubText),
    post_context: frame.post_context?.map(scrubText)
  });
}
function scrubContexts(contexts) {
  const kept = {};
  for (const [name, context] of Object.entries(contexts)) {
    if (!KEPT_CONTEXTS.has(name) || !context) continue;
    const { name: _deviceName, ...withoutName } = context;
    kept[name] = scrubDeep(name === "device" ? withoutName : context);
  }
  return kept;
}
function scrubErrorReport(event) {
  const { extra: _extra, user, request, exception, breadcrumbs, contexts, tags, message, logentry, transaction, ...rest } = event;
  return defined({
    ...rest,
    message: message === void 0 ? void 0 : scrubText(message),
    logentry: logentry === void 0 ? void 0 : scrubDeep(logentry),
    transaction: transaction === void 0 ? void 0 : scrubText(transaction),
    user: user?.id === void 0 ? void 0 : { id: user.id },
    request: request ? scrubRequest(request) : void 0,
    exception: exception ? {
      ...exception,
      values: exception.values?.map(
        (value) => defined({
          ...value,
          value: value.value === void 0 ? void 0 : scrubText(value.value),
          stacktrace: value.stacktrace ? {
            ...value.stacktrace,
            frames: value.stacktrace.frames?.map(scrubFrame)
          } : void 0
        })
      )
    } : void 0,
    breadcrumbs: breadcrumbs?.map(scrubBreadcrumb),
    contexts: contexts ? scrubContexts(contexts) : void 0,
    tags: tags ? scrubDeep(tags) : void 0
  });
}

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/claims.ts
import { z as z10 } from "zod";
var ClaimMember = z10.object({ memberId: Id });
function claimableMembers(members) {
  return members.filter((m) => m.userId === null);
}

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/flags.ts
var defaultFeatureFlags = Object.freeze({ ads: false });
var isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
function mergeFeatureFlags(override, base = defaultFeatureFlags) {
  const merged = { ...base };
  if (!isRecord(override)) return merged;
  for (const key of Object.keys(base)) {
    const value = override[key];
    if (typeof value === typeof base[key]) merged[key] = value;
  }
  return merged;
}
function parseFeatureFlagsJson(json) {
  if (!json) return mergeFeatureFlags(void 0);
  try {
    return mergeFeatureFlags(JSON.parse(json));
  } catch {
    return mergeFeatureFlags(void 0);
  }
}

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/format.ts
function formatAmount(amount, currency, locale, options = {}) {
  const digits = minorUnitDigits(currency);
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: options.currencyDisplay ?? "symbol",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
    // Intl.NumberFormat v3 (ES2023) formats decimal strings exactly; the ES2022
    // lib typings only know the number overload.
  }).format(toDecimalString(amount, digits));
}
function toDecimalString(amount, digits) {
  if (!Number.isSafeInteger(amount)) throw new RangeError("Amount must be a safe integer");
  const sign = amount < 0 ? "-" : "";
  const abs = String(Math.abs(amount)).padStart(digits + 1, "0");
  if (digits === 0) return sign + abs;
  return `${sign}${abs.slice(0, -digits)}.${abs.slice(-digits)}`;
}
function formatDayParts(date, locale) {
  const [year, month, day] = date.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  const part = (options) => new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(utc);
  return { weekday: part({ weekday: "short" }), day: part({ day: "numeric" }), month: part({ month: "short" }) };
}
function formatDate(date, locale) {
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month - 1, day))
  );
}

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/group-lifecycle.ts
function canDeleteGroup(group, members, userId) {
  const me = members.find((m) => m.userId === userId);
  if (!me) return false;
  const owner = members.find((m) => m.id === group.ownerMemberId);
  return me.id === group.ownerMemberId || owner?.userId == null;
}
var canLeaveGroup = (balance) => balance === 0;
function memberRemovalRefusal(group, target, myMemberId) {
  if (target.id === myMemberId) return "use_leave";
  if (target.userId === null) return "no_account";
  if (target.id === group.ownerMemberId) return "owner";
  return null;
}

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/history.ts
var UNDOABLE_CHANGE_KINDS = [
  "entry.create",
  "entry.edit",
  "entry.delete",
  "entry.restore",
  "member.rename",
  "member.attendance",
  "settings.update",
  "claim"
];
var isUndoable = (change) => change.undoneByChangeId === null && UNDOABLE_CHANGE_KINDS.includes(change.kind);
var ENTRY_FIELDS = [
  "kind",
  "title",
  "amount",
  "currency",
  "rateToBase",
  "date",
  "category",
  "payers",
  "recipients",
  "split",
  "from",
  "to",
  "expenseId",
  "receiptPhotoId"
];
var field = (entry, key) => key === "expenseId" && entry.kind === "settlement" ? entry.expenseId ?? null : entry[key];
function changedEntryFields(before, after) {
  return ENTRY_FIELDS.filter((key) => JSON.stringify(field(before, key)) !== JSON.stringify(field(after, key)));
}

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/group-settings.ts
import { z as z11 } from "zod";
var GroupSettingsUpdate = z11.object({
  /** Debt simplification: minimum number of transfers (default on). */
  simplifyDebts: z11.boolean().optional()
}).strict();
function availableGroupActions(group) {
  const synced = !group.local;
  return {
    groupLink: synced,
    claiming: synced,
    changeHistory: synced,
    archiving: synced,
    tripDates: synced,
    reminders: synced,
    pushSettings: synced,
    payoutDetails: synced,
    receiptPhotos: synced,
    foreignCurrencies: synced,
    stats: synced,
    leaving: synced,
    reporting: synced,
    ownership: synced
  };
}

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/ledger.ts
var negate = (xs) => xs.map((x) => ({ memberId: x.memberId, amount: -x.amount || 0 }));
function entryEffect(entry, baseCurrency) {
  if (entry.kind === "settlement") return { paid: [], consumed: [] };
  const holders = entry.kind === "expense" ? entry.payers : entry.recipients;
  const toBase = (xs) => convertAllocations(mergeAllocations(xs), entry.rateToBase, entry.currency, baseCurrency);
  const paid = toBase(holders);
  const consumed = toBase(resolveSplit(entry.split, entry.amount));
  return entry.kind === "expense" ? { paid, consumed } : { paid: negate(paid), consumed: negate(consumed) };
}
function entryBalanceDelta(entry, baseCurrency) {
  if (entry.kind === "settlement") {
    const [converted] = convertAllocations(
      [{ memberId: entry.from, amount: entry.amount }],
      entry.rateToBase,
      entry.currency,
      baseCurrency
    );
    const amount = converted.amount;
    return mergeAllocations([
      { memberId: entry.from, amount },
      { memberId: entry.to, amount: -amount }
    ]);
  }
  const { paid, consumed } = entryEffect(entry, baseCurrency);
  return mergeAllocations([...paid, ...negate(consumed)]);
}
var isActive = (entry) => entry.deletedAt === null;
function computeBalances(entries, baseCurrency) {
  const balances = /* @__PURE__ */ new Map();
  for (const entry of entries.filter(isActive)) {
    for (const d of entryBalanceDelta(entry, baseCurrency)) {
      balances.set(d.memberId, (balances.get(d.memberId) ?? 0) + d.amount);
    }
  }
  return balances;
}
function memberShare(entry, memberId, baseCurrency) {
  return entryEffect(entry, baseCurrency).consumed.find((c) => c.memberId === memberId)?.amount ?? 0;
}
function dailyTotals(entries, baseCurrency) {
  const totals = /* @__PURE__ */ new Map();
  for (const entry of entries.filter(isActive)) {
    if (entry.kind === "settlement") continue;
    const amount = entryEffect(entry, baseCurrency).consumed.reduce((acc, c) => acc + c.amount, 0);
    totals.set(entry.date, (totals.get(entry.date) ?? 0) + amount);
  }
  return totals;
}
function dailyStats(entries, baseCurrency) {
  const days = /* @__PURE__ */ new Map();
  const bucket = (date, memberId) => {
    let day = days.get(date);
    if (!day) days.set(date, day = /* @__PURE__ */ new Map());
    let stats = day.get(memberId);
    if (!stats) day.set(memberId, stats = { paid: 0, consumed: 0 });
    return stats;
  };
  for (const entry of entries.filter(isActive)) {
    if (entry.kind === "settlement") continue;
    const { paid, consumed } = entryEffect(entry, baseCurrency);
    for (const p of paid) bucket(entry.date, p.memberId).paid += p.amount;
    for (const c of consumed) bucket(entry.date, c.memberId).consumed += c.amount;
  }
  return new Map([...days.entries()].sort(([a], [b]) => a < b ? -1 : 1));
}
var byAmountDescThenId = (a, b) => b.amount - a.amount || (a.memberId < b.memberId ? -1 : a.memberId > b.memberId ? 1 : 0);
function simplifiedTransfers(balances) {
  const creditors = [];
  const debtors = [];
  for (const [memberId, amount] of balances) {
    if (amount > 0) creditors.push({ memberId, amount });
    if (amount < 0) debtors.push({ memberId, amount: -amount });
  }
  const transfers = [];
  while (creditors.length > 0 && debtors.length > 0) {
    creditors.sort(byAmountDescThenId);
    debtors.sort(byAmountDescThenId);
    const creditor = creditors[0];
    const debtor = debtors[0];
    const amount = Math.min(creditor.amount, debtor.amount);
    transfers.push({ from: debtor.memberId, to: creditor.memberId, amount });
    creditor.amount -= amount;
    debtor.amount -= amount;
    if (creditor.amount === 0) creditors.shift();
    if (debtor.amount === 0) debtors.shift();
  }
  return transfers;
}
function pairwiseTransfers(entries, baseCurrency) {
  const debts = /* @__PURE__ */ new Map();
  const addDebt = (debtor, creditor, amount) => {
    if (debtor === creditor || amount === 0) return;
    let row = debts.get(debtor);
    if (!row) debts.set(debtor, row = /* @__PURE__ */ new Map());
    row.set(creditor, (row.get(creditor) ?? 0) + amount);
  };
  for (const entry of entries.filter(isActive)) {
    if (entry.kind === "settlement") {
      const [delta] = entryBalanceDelta(entry, baseCurrency).filter((d) => d.memberId === entry.from);
      addDebt(entry.to, entry.from, delta.amount);
      continue;
    }
    const { paid, consumed } = entryEffect(entry, baseCurrency);
    const sign = entry.kind === "expense" ? 1 : -1;
    const holderWeights = paid.map((p) => ({ memberId: p.memberId, weight: Math.abs(p.amount) }));
    for (const c of consumed) {
      for (const part of allocate(Math.abs(c.amount), holderWeights)) {
        if (sign > 0) addDebt(c.memberId, part.memberId, part.amount);
        else addDebt(part.memberId, c.memberId, part.amount);
      }
    }
  }
  const transfers = [];
  const members = [.../* @__PURE__ */ new Set([...debts.keys(), ...[...debts.values()].flatMap((r) => [...r.keys()])])].sort();
  for (let i = 0; i < members.length; i++) {
    for (let j = i + 1; j < members.length; j++) {
      const a = members[i];
      const b = members[j];
      const net = (debts.get(a)?.get(b) ?? 0) - (debts.get(b)?.get(a) ?? 0);
      if (net > 0) transfers.push({ from: a, to: b, amount: net });
      if (net < 0) transfers.push({ from: b, to: a, amount: -net });
    }
  }
  return transfers;
}

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/notifications.ts
import { z as z12 } from "zod";
var PushTokenRegistration = z12.object({
  token: z12.string().min(1).max(255),
  platform: z12.enum(["ios", "android"]),
  /** UI language of the app on that device; notification texts use it. */
  locale: z12.string().min(1).max(35)
});
var PushTokenRemoval = z12.object({ token: z12.string().min(1).max(255) });
var NotificationSetting = z12.strictObject({ enabled: z12.boolean() });
var NudgeRequest = z12.object({ memberId: Id });
function concernedMemberIds(event, members) {
  switch (event.type) {
    case "entryCreated":
      return event.entry.kind === "settlement" ? [event.entry.to] : [...referencedMemberIds(event.entry)];
    case "entryEdited":
      return [...referencedMemberIds(event.before), ...referencedMemberIds(event.after)];
    case "entryDeleted":
      return [...referencedMemberIds(event.entry)];
    case "claim":
      return members.map((m) => m.id);
    case "nudge":
      return [event.toMemberId];
  }
}
function notificationRecipients(event, members, actorUserId) {
  const byId = new Map(members.map((m) => [m.id, m]));
  const users = /* @__PURE__ */ new Set();
  for (const id of concernedMemberIds(event, members)) {
    const userId = byId.get(id)?.userId;
    if (userId && userId !== actorUserId) users.add(userId);
  }
  return [...users];
}
var defaultPushBurstOptions = { quietMs: 3e4, maxWaitMs: 12e4 };
function burstKey(p) {
  switch (p.kind) {
    // Personal and rare: never merged.
    case "nudge":
    case "claim":
      return `${p.kind}|${p.id}`;
    // Only "refresh this group": one per recipient and group.
    case "sync":
      return `sync|${p.recipientUserId}|${p.groupId}`;
    default:
      return [p.kind, p.recipientUserId, p.groupId, p.actorUserId, p.entryKind].join("|");
  }
}
function groupPushBursts(pending, now, options = defaultPushBurstOptions) {
  const bursts = /* @__PURE__ */ new Map();
  const ordered = [...pending].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  for (const p of ordered) {
    const key = burstKey(p);
    bursts.set(key, [...bursts.get(key) ?? [], p]);
  }
  const at = Date.parse(now);
  return [...bursts.values()].filter((burst) => {
    const first = burst[0];
    const last = burst.at(-1);
    if (first.kind === "nudge" || first.kind === "claim") return true;
    return at - Date.parse(last.createdAt) >= options.quietMs || at - Date.parse(first.createdAt) >= options.maxWaitMs;
  });
}
var plNouns = {
  expense: { one: "wydatek", few: "wydatki", many: "wydatk\xF3w" },
  income: { one: "wp\u0142yw", few: "wp\u0142ywy", many: "wp\u0142yw\xF3w" },
  settlement: { one: "sp\u0142at\u0119", few: "sp\u0142aty", many: "sp\u0142at" }
};
var enNouns = {
  expense: { one: "expense", other: "expenses" },
  income: { one: "income", other: "incomes" },
  settlement: { one: "settlement", other: "settlements" }
};
var plVerbs = { entryCreated: "dodano", entryEdited: "zmieniono", entryDeleted: "usuni\u0119to" };
var enVerbs = { entryCreated: "added", entryEdited: "edited", entryDeleted: "deleted" };
function plPlural(count, forms) {
  const category = new Intl.PluralRules("pl").select(count);
  return category === "one" ? forms.one : category === "few" ? forms.few : forms.many;
}
function pushMessageBody(summary, locale) {
  const s = { ...summary, actorName: summary.actorName ?? deletedUserName(locale) };
  const polish = locale.split("-")[0] === "pl";
  const money = s.amount !== null && s.currency ? formatAmount(s.amount, s.currency, polish ? "pl" : "en") : null;
  switch (s.kind) {
    case "nudge":
      if (polish) return money ? `${s.actorName} przypomina o zwrocie ${money}` : `${s.actorName} przypomina o rozliczeniu`;
      return money ? `${s.actorName} reminds you to pay back ${money}` : `${s.actorName} reminds you to settle up`;
    case "claim":
      if (s.memberName === null) return polish ? `Przej\u0119cie profilu: ${s.actorName}` : `${s.actorName} claimed a profile`;
      return polish ? `Przej\u0119cie profilu ${s.memberName}: ${s.actorName}` : `${s.actorName} claimed the ${s.memberName} profile`;
  }
  const entryKind = s.entryKind ?? "expense";
  if (s.kind === "entryCreated" && entryKind === "settlement") {
    const details = [money, s.entryTitle].filter(Boolean).map((x) => ` \xB7 ${x}`).join("");
    if (polish) {
      const nominative = { one: "sp\u0142ata", few: "sp\u0142aty", many: "sp\u0142at" };
      return s.count === 1 ? `${s.actorName}: sp\u0142ata dla Ciebie${details}` : `${s.actorName}: ${s.count} ${plPlural(s.count, nominative)} dla Ciebie`;
    }
    return s.count === 1 ? `${s.actorName} paid you back${details}` : `${s.actorName} paid you back ${s.count} times`;
  }
  const title = s.count === 1 && s.entryTitle && entryKind !== "settlement" ? s.entryTitle : null;
  if (polish) {
    const verb2 = plVerbs[s.kind];
    const noun2 = plNouns[entryKind];
    if (s.count > 1) return `${s.actorName}: ${verb2} ${s.count} ${plPlural(s.count, noun2)}`;
    return title ? `${s.actorName}: ${verb2} ${noun2.one} \u201E${title}\u201D` : `${s.actorName}: ${verb2} ${noun2.one}`;
  }
  const verb = enVerbs[s.kind];
  const noun = enNouns[entryKind];
  if (s.count > 1) return `${s.actorName} ${verb} ${s.count} ${noun.other}`;
  return title ? `${s.actorName} ${verb} the ${noun.one} \u201C${title}\u201D` : `${s.actorName} ${verb} ${entryKind === "income" ? "an" : "a"} ${noun.one}`;
}
var NUDGE_INTERVAL_MS = 24 * 60 * 60 * 1e3;
function nextNudgeAt(lastNudgeAt) {
  return lastNudgeAt === null ? null : new Date(Date.parse(lastNudgeAt) + NUDGE_INTERVAL_MS).toISOString();
}
function canNudge(lastNudgeAt, now) {
  const next = nextNudgeAt(lastNudgeAt);
  return next === null || Date.parse(now) >= Date.parse(next);
}

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/paid-back.ts
function paidBackStatus(expense, entries, baseCurrency) {
  const payers = new Set(expense.payers.map((p) => p.memberId));
  const returned = /* @__PURE__ */ new Map();
  for (const e of entries) {
    if (e.kind !== "settlement" || e.expenseId !== expense.id || e.deletedAt !== null) continue;
    const amount = convert(e.amount, e.rateToBase, e.currency, baseCurrency);
    returned.set(e.from, (returned.get(e.from) ?? 0) + amount);
  }
  const shares = new Map(entryEffect(expense, baseCurrency).consumed.map((c) => [c.memberId, c.amount]));
  const memberIds = /* @__PURE__ */ new Set([...shares.keys(), ...returned.keys()]);
  return [...memberIds].filter((memberId) => !payers.has(memberId)).map((memberId) => {
    const share = shares.get(memberId) ?? 0;
    const back = returned.get(memberId) ?? 0;
    return {
      memberId,
      status: back >= share ? "paid" : back > 0 ? "partly" : "owes",
      share,
      returned: back,
      remaining: Math.max(share - back, 0),
      overpaid: Math.max(back - share, 0)
    };
  });
}
function linkedExpenseOf(settlement, entries) {
  if (!settlement.expenseId) return null;
  const expense = entries.find((e) => e.kind === "expense" && e.id === settlement.expenseId);
  return expense && expense.deletedAt === null ? expense : "deleted";
}
function largestPayer(expense) {
  return expense.payers.reduce((max, p) => p.amount > max.amount ? p : max).memberId;
}
function linkFits(expense, pair) {
  const payers = new Set(expense.payers.map((p) => p.memberId));
  return (!pair.from || !payers.has(pair.from)) && (!pair.to || payers.has(pair.to));
}
function openShares(entries, baseCurrency, filter) {
  const expenses = entries.filter((e) => e.kind === "expense" && e.deletedAt === null).filter((e) => !filter.to || e.payers.some((p) => p.memberId === filter.to)).sort((a, b) => compareDesc(a.date, b.date) || compareDesc(a.createdAt, b.createdAt));
  return expenses.flatMap(
    (expense) => paidBackStatus(expense, entries, baseCurrency).filter((p) => p.remaining > 0 && (!filter.from || p.memberId === filter.from)).map((p) => ({ expense, memberId: p.memberId, to: filter.to || largestPayer(expense), remaining: p.remaining }))
  );
}
var compareDesc = (a, b) => a < b ? 1 : a > b ? -1 : 0;

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/payout-details.ts
import { z as z13 } from "zod";
var optionalCode = (pattern, message) => z13.string().max(64).nullable().transform((value) => {
  const normalized = (value ?? "").replace(/[\s-]/g, "").toUpperCase();
  return normalized === "" ? null : normalized;
}).pipe(z13.string().regex(pattern, message).nullable());
var PayoutDetails = z13.object({
  /** A bank account number: a Polish NRB (26 digits) or an IBAN. */
  bankAccount: optionalCode(/^([A-Z]{2}\d{2})?[A-Z0-9]{10,30}$/, "invalid bank account number"),
  /** A phone number registered for BLIK transfers, optionally with a `+` country code. */
  blikPhone: optionalCode(/^\+?\d{9,15}$/, "invalid phone number")
});
var hasPayoutDetails = (details) => details.bankAccount !== null || details.blikPhone !== null;
function formatBankAccount(account) {
  const groups = (s) => s.match(/.{1,4}/g)?.join(" ") ?? s;
  return /^\d{26}$/.test(account) ? `${account.slice(0, 2)} ${groups(account.slice(2))}` : groups(account);
}

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/photos.ts
import { z as z14 } from "zod";
var PHOTO_LIMITS = {
  /** Largest accepted file, bytes. A 1600 px JPEG is usually well under 1 MB. */
  maxBytes: 3 * 1024 * 1024,
  /** Receipt uploads per entry (retakes and replacements count). An entry shows one receipt. */
  maxUploadsPerEntry: 5,
  /** Uploads (receipts + avatars) per account in any 24 hours. */
  maxUploadsPerDay: 50
};
var RECEIPT_MAX_DIMENSION = 1600;
var AVATAR_MAX_DIMENSION = 512;
var PHOTO_JPEG_QUALITY = 0.7;
var RECEIPT_RETENTION_DAYS = 365;
function receiptRetentionCutoff(now) {
  return new Date(now.getTime() - RECEIPT_RETENTION_DAYS * 24 * 60 * 60 * 1e3);
}
var PhotoContentType = z14.literal("image/jpeg");
var PhotoUploadRequest = z14.object({
  contentType: PhotoContentType,
  size: z14.int().positive()
});
var ReceiptUploadRequest = PhotoUploadRequest.extend({ entryId: Id });
var AvatarUpdate = z14.object({ photoId: Id });
function uploadedPhotoProblem(object) {
  if (!object || object.size <= 0) return "invalid";
  if (object.size > PHOTO_LIMITS.maxBytes) return "too_large";
  const type = object.contentType?.split(";")[0]?.trim().toLowerCase();
  return type === "image/jpeg" ? null : "invalid";
}
function downscaledSize(size, max) {
  const longer = Math.max(size.width, size.height);
  if (longer <= max) return { width: size.width, height: size.height };
  const scale = max / longer;
  const fit = (side) => side === longer ? max : Math.max(1, Math.round(side * scale));
  return { width: fit(size.width), height: fit(size.height) };
}
function photoEditPlan(size, maxDimension, options) {
  const plan = {};
  let edited = { width: size.width, height: size.height };
  if (options.square) {
    const side = Math.min(size.width, size.height);
    plan.crop = {
      originX: Math.floor((size.width - side) / 2),
      originY: Math.floor((size.height - side) / 2),
      width: side,
      height: side
    };
    edited = { width: side, height: side };
  }
  const target = downscaledSize(edited, maxDimension);
  if (target.width !== edited.width || target.height !== edited.height) plan.resize = target;
  return plan;
}

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/rates.ts
import { z as z15 } from "zod";
var SIGNIFICANT_DIGITS = 6;
var MAX_FRACTION_DIGITS = 10;
function parseDecimal(rate) {
  ExchangeRate.parse(rate);
  const [intPart, fracPart = ""] = rate.split(".");
  return { units: BigInt(`${intPart}${fracPart}`), scale: fracPart.length };
}
function crossRate(numerator, denominator) {
  const a = parseDecimal(numerator);
  const b = parseDecimal(denominator);
  const n = a.units * 10n ** BigInt(b.scale);
  const d = b.units * 10n ** BigInt(a.scale);
  let magnitude;
  const intPart = n / d;
  if (intPart > 0n) {
    magnitude = intPart.toString().length;
  } else {
    magnitude = 0;
    while (n * 10n ** BigInt(1 - magnitude) < d) magnitude -= 1;
  }
  const fractionDigits = Math.min(MAX_FRACTION_DIGITS, Math.max(0, SIGNIFICANT_DIGITS - magnitude));
  const scaled = n * 10n ** BigInt(fractionDigits);
  const rounded = (2n * scaled + d) / (2n * d);
  if (rounded === 0n) throw new RangeError("Rate too small to represent");
  const digits = rounded.toString().padStart(fractionDigits + 1, "0");
  const whole = digits.slice(0, digits.length - fractionDigits);
  const fraction = digits.slice(digits.length - fractionDigits).replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole;
}
function ratesToBase(perEur, base) {
  const all = { EUR: "1", ...perEur };
  const basePerEur = all[base];
  if (basePerEur === void 0) return null;
  return Object.fromEntries(
    Object.entries(all).map(([currency, perEurRate]) => [
      currency,
      currency === base ? "1" : crossRate(basePerEur, perEurRate)
    ])
  );
}
function pickRateDay(days, date) {
  let best;
  for (const day of days) {
    if (day.date <= date && (best === void 0 || day.date > best.date)) best = day;
  }
  return best;
}
var RateTable = z15.object({
  base: CurrencyCode,
  date: LocalDate,
  ratesDate: LocalDate,
  rates: z15.record(CurrencyCode, ExchangeRate)
});

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/reports.ts
import { z as z16 } from "zod";
var REPORT_REASONS = ["illegal", "sexual", "violence", "harassment", "privacy", "spam", "other"];
var ReportReason = z16.enum(REPORT_REASONS);
var REPORT_DETAILS_MAX_LENGTH = 1e3;
var REPORT_TARGET_KINDS = ["photo", "entry", "member", "group"];
var ReportTargetKind = z16.enum(REPORT_TARGET_KINDS);
var reportFields = {
  reason: ReportReason,
  details: z16.string().trim().max(REPORT_DETAILS_MAX_LENGTH).default("")
};
var PhotoReportRequest = z16.strictObject({ photoId: Id, ...reportFields });
var ContentReportByKind = z16.discriminatedUnion("kind", [
  z16.object({ kind: z16.literal("photo"), photoId: Id, ...reportFields }),
  z16.object({ kind: z16.literal("entry"), groupId: Id, entryId: Id, ...reportFields }),
  z16.object({ kind: z16.literal("member"), groupId: Id, memberId: Id, ...reportFields }),
  z16.object({ kind: z16.literal("group"), groupId: Id, ...reportFields })
]);
var ContentReportRequest = z16.union([
  ContentReportByKind,
  PhotoReportRequest.transform((report) => ({ kind: "photo", ...report }))
]);
var DEFAULT_GROUP_EMOJI = "\u{1F465}";
var ACCOUNT_BLOCKED = "ACCOUNT_BLOCKED";
var AccountBlockRequest = z16.object({
  reason: z16.string().trim().max(REPORT_DETAILS_MAX_LENGTH).default("")
});

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/settle-up.ts
function settleUp(entries, group, memberIds) {
  const computed = computeBalances(entries, group.baseCurrency);
  const ids = [...memberIds, ...[...computed.keys()].filter((id) => !memberIds.includes(id))];
  return {
    balances: ids.map((memberId) => ({ memberId, amount: computed.get(memberId) ?? 0 })),
    transfers: group.simplifyDebts ? simplifiedTransfers(computed) : pairwiseTransfers(entries, group.baseCurrency)
  };
}

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/settle-up-summary.ts
function settleUpSummary(input) {
  const { group, entries, members, settleUp: settleUp2, payoutDetails, locale, labels } = input;
  const money = (amount) => formatAmount(amount, group.baseCurrency, locale);
  const name = (memberId) => members.find((m) => m.id === memberId)?.displayName ?? "?";
  const expenses = entries.filter((e) => e.kind === "expense" && e.deletedAt === null).map((e) => `${e.title} ${money(convert(e.amount, e.rateToBase, e.currency, group.baseCurrency))}`);
  const transfers = settleUp2.transfers.flatMap((t) => {
    const details = payoutDetails?.[t.to];
    return [
      `${name(t.from)} \u2192 ${name(t.to)}: ${money(t.amount)}`,
      ...details?.bankAccount ? [`  ${labels.bankAccount}: ${formatBankAccount(details.bankAccount)}`] : [],
      ...details?.blikPhone ? [`  ${labels.blikPhone}: ${details.blikPhone}`] : []
    ];
  });
  const header = expenses.length > 0 ? [group.name, expenses.join(" \xB7 ")] : [group.name];
  return [...header, "", ...transfers].join("\n");
}

// ../../../../../tmp/tmp.IBpKxFqFSg/release/packages/shared/src/stats.ts
var byMemberId = (a, b) => a.memberId < b.memberId ? -1 : a.memberId > b.memberId ? 1 : 0;
var sumConsumed = (xs) => xs.reduce((acc, m) => acc + m.consumed, 0);
function groupStats(entries, baseCurrency) {
  const totals = /* @__PURE__ */ new Map();
  const days = [];
  for (const [date, day] of dailyStats(entries, baseCurrency)) {
    const members2 = [...day].map(([memberId, s]) => ({ memberId, paid: s.paid, consumed: s.consumed })).sort(byMemberId);
    for (const m of members2) {
      const t = totals.get(m.memberId) ?? { memberId: m.memberId, paid: 0, consumed: 0 };
      totals.set(m.memberId, { memberId: m.memberId, paid: t.paid + m.paid, consumed: t.consumed + m.consumed });
    }
    days.push({ date, members: members2, total: sumConsumed(members2) });
  }
  const byCategory = /* @__PURE__ */ new Map();
  for (const entry of entries) {
    if (entry.deletedAt !== null || entry.kind === "settlement") continue;
    const amount = entryEffect(entry, baseCurrency).consumed.reduce((acc, c) => acc + c.amount, 0);
    byCategory.set(entry.category, (byCategory.get(entry.category) ?? 0) + amount);
  }
  const order = Category.options;
  const categories = [...byCategory].filter(([, amount]) => amount !== 0).map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount || order.indexOf(a.category) - order.indexOf(b.category));
  const members = [...totals.values()].sort(byMemberId);
  return { baseCurrency, days, members, categories, total: sumConsumed(members) };
}
export {
  ACCOUNT_BLOCKED,
  APP_PLATFORMS,
  AVATAR_MAX_DIMENSION,
  AccountBlockRequest,
  AccountDeletion,
  AdFreeGrantRequest,
  AppConfig,
  AppNotice,
  AppNotices,
  AppVersion,
  Attendance,
  AttendanceRange,
  AvatarUpdate,
  CATEGORY_KEYWORDS,
  Category,
  ClaimMember,
  ContentReportRequest,
  CurrencyCode,
  DEFAULT_GROUP_EMOJI,
  DELETED_USER_NAMES,
  ENTRY_FIELDS,
  Entitlement,
  EntitlementSource,
  Entry,
  EntryUpdate,
  EntryVersionCheck,
  ExchangeRate,
  Expense,
  Group,
  GroupSettingsUpdate,
  Id,
  Income,
  LocalDate,
  Member,
  MemberAttendanceUpdate,
  MemberName,
  MemberRename,
  MinSupported,
  MinorAmount,
  NUDGE_INTERVAL_MS,
  NewEntry,
  NewGroup,
  NewMember,
  NewMemberName,
  NewQuickBill,
  NotificationSetting,
  NudgeRequest,
  PHOTO_JPEG_QUALITY,
  PHOTO_LIMITS,
  PayoutDetails,
  PhotoContentType,
  PhotoReportRequest,
  PhotoUploadRequest,
  PositiveMinorAmount,
  PushTokenRegistration,
  PushTokenRemoval,
  QUICK_BILL_EMOJI,
  RECEIPT_MAX_DIMENSION,
  RECEIPT_RETENTION_DAYS,
  REDACTED_TEXT,
  REPORT_DETAILS_MAX_LENGTH,
  REPORT_REASONS,
  REPORT_TARGET_KINDS,
  RateTable,
  ReceiptUploadRequest,
  ReportReason,
  ReportTargetKind,
  Settlement,
  Split,
  UNDOABLE_CHANGE_KINDS,
  activeEntitlements,
  allocate,
  attendanceFromDays,
  availableGroupActions,
  canDeleteGroup,
  canLeaveGroup,
  canNudge,
  canRenameMember,
  changedEntryFields,
  claimableMembers,
  clientVersionOf,
  compareVersions,
  computeBalances,
  convert,
  convertAllocations,
  crossRate,
  dailyStats,
  dailyTotals,
  defaultEntryDate,
  defaultFeatureFlags,
  defaultParticipants,
  defaultPushBurstOptions,
  deletedUserName,
  downscaledSize,
  entryBalanceDelta,
  entryEffect,
  entryFromEdit,
  entryFromNew,
  equalExpenseDefaults,
  formatAmount,
  formatBankAccount,
  formatDate,
  formatDayParts,
  groupPushBursts,
  groupStats,
  hasEntitlement,
  hasPayoutDetails,
  isAppPlatform,
  isEdited,
  isGrantActive,
  isPresentOn,
  isRedacted,
  isUndoable,
  isUnitRate,
  largestPayer,
  linkFits,
  linkedExpenseOf,
  memberName,
  memberRemovalRefusal,
  memberShare,
  mergeAllocations,
  mergeFeatureFlags,
  minorUnitDigits,
  nextDay,
  nextNudgeAt,
  normalizeAttendance,
  noticeAppliesTo,
  notificationRecipients,
  openShares,
  paidBackStatus,
  pairwiseTransfers,
  parseAppVersion,
  parseFeatureFlagsJson,
  participantsOnDateChange,
  photoEditPlan,
  pickRateDay,
  presentDays,
  pushMessageBody,
  ratesToBase,
  receiptRetentionCutoff,
  referencedMemberIds,
  requiresUpdate,
  resolveSplit,
  scrubErrorReport,
  scrubUrl,
  settleUp,
  settleUpSummary,
  shouldShowAds,
  simplifiedTransfers,
  splitEvenly,
  suggestCategory,
  toNewEntry,
  tripDays,
  uploadedPhotoProblem,
  validateEntryInGroup
};
