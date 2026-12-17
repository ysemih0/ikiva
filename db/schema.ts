import {
  sqliteTable as table,
  text,
  integer as num,
  index,
  primaryKey,
} from "drizzle-orm/sqlite-core";
export const people = table(
  "people",
  {
    id: text().primaryKey(),
    owner: text().notNull().unique(),
    created: num().notNull(),
    active: num().notNull(),
    hidden: num().notNull(),
    rev: num().notNull(),
    data: text().notNull(),
  },
  (t) => [index("pool").on(t.active, t.hidden, t.id)],
);
const person = () =>
  text()
    .notNull()
    .references(() => people.id, { onDelete: "cascade" });
export const actions = table(
  "actions",
  {
    actor: person(),
    peer: person(),
    kind: text().notNull(),
    at: num().notNull(),
    seen: num().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.actor, t.peer] }),
    index("received").on(t.peer, t.kind),
  ],
);
export const chat = table(
  "chat",
  {
    id: num().primaryKey({ autoIncrement: true }),
    sender: person(),
    recipient: person(),
    body: text().notNull(),
    at: num().notNull(),
  },
  (t) => [index("thread").on(t.recipient, t.sender, t.id)],
);
export const reports = table(
  "reports",
  {
    id: text().primaryKey(),
    actor: person(),
    peer: person(),
    reason: text().notNull(),
    at: num().notNull(),
    state: text().notNull(),
    kind: text().notNull().default("general"),
  },
  (t) => [index("queue").on(t.state, t.at)],
);
export const links = table(
  "links",
  {
    token: text().primaryKey(),
    host: person(),
    guest: text().references(() => people.id, { onDelete: "cascade" }),
    expires: num().notNull(),
    confirmed: num().notNull(),
    // Karşılaştırma türü (core/modes.mjs). Davet bu türe onay verir, rapor bu türde hesaplanır.
    mode: text().notNull().default("romantic"),
  },
  (t) => [index("host").on(t.host), index("guest").on(t.guest)],
);
export const limits = table(
  "limits",
  { key: text().primaryKey(), hits: num().notNull(), until: num().notNull() },
  (t) => [index("expiry").on(t.until)],
);
export const outcomes = table(
  "outcomes",
  {
    actor: person(),
    peer: person(),
    stage: text().notNull(),
    at: num().notNull(),
    data: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.actor, t.peer, t.stage] })],
);

export const exposures = table(
  "exposures",
  {
    actor: person(),
    peer: person(),
    day: num().notNull(),
    version: text().notNull(),
    position: num().notNull(),
    indexScore: num(),
    coverage: num().notNull(),
    model: text().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.actor, t.peer, t.day] }),
    index("exposed_peer").on(t.peer),
  ],
);
export const credentials = table("credentials", {
  owner: text()
    .primaryKey()
    .references(() => people.owner, { onDelete: "cascade" }),
  username: text().notNull().unique(),
  verifier: text().notNull(),
  version: num().notNull(),
});
export const sessions = table(
  "sessions",
  {
    digest: text().primaryKey(),
    owner: text()
      .notNull()
      .references(() => people.owner, { onDelete: "cascade" }),
    expires: num().notNull(),
  },
  (t) => [
    index("session_owner").on(t.owner),
    index("session_expiry").on(t.expires),
  ],
);
// One reveal photo per person. Readable only by a mutual match, ten minutes after the match, when both sides have one.
export const photos = table("photos", {
  person: text()
    .primaryKey()
    .references(() => people.id, { onDelete: "cascade" }),
  data: text().notNull(),
  at: num().notNull(),
});
// Romantik dışı keşif (arkadaşlık, entelektüel, proje). Kişi her modu ayrı açar; ayarlar people.data.circle içinde.
export const circles = table(
  "circles",
  { person: person(), mode: text().notNull() },
  (t) => [primaryKey({ columns: [t.mode, t.person] })],
);
// Mod başına beğeni/geçme. Romantik ilişki actions'ta kalır; engel (actions.kind='block') her modu kapatır.
export const ties = table(
  "ties",
  {
    actor: person(),
    peer: person(),
    mode: text().notNull(),
    kind: text().notNull(),
    at: num().notNull(),
    seen: num().notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.actor, t.peer, t.mode] }),
    index("tie_peer").on(t.peer, t.mode, t.kind),
  ],
);
// Düşünce kartları (core/thoughts.mjs). En çok 3; yalnız karşılıklı eşleşme veya onaylı davet görür. Model girdisi değildir.
export const thoughts = table(
  "thoughts",
  {
    person: person(),
    prompt: text().notNull(),
    body: text().notNull(),
    at: num().notNull(),
  },
  (t) => [primaryKey({ columns: [t.person, t.prompt] })],
);
// KVKK m.11/m.13 başvuruları. Sahip silinse de kayıt yanıt süresi ve ispat için kalır (owner bağsız); kapanıştan 1 yıl sonra sweep siler.
export const requests = table(
  "requests",
  {
    id: text().primaryKey(),
    owner: text().notNull(),
    kind: text().notNull(),
    body: text().notNull(),
    at: num().notNull(),
    state: text().notNull(),
    answer: text().notNull().default(""),
    closed: num(),
  },
  (t) => [
    index("request_owner").on(t.owner),
    index("request_queue").on(t.state, t.at),
  ],
);
// İmha kaydı (Silme, Yok Etme veya Anonim Hale Getirilme Yönetmeliği m.7). İçerik tutmaz; owner 35 gün sonra boşaltılır, kayıt 3 yıl sonra silinir.
export const erasures = table(
  "erasures",
  {
    id: num().primaryKey({ autoIncrement: true }),
    at: num().notNull(),
    reason: text().notNull(),
    count: num().notNull(),
    owner: text(),
  },
  (t) => [index("erasure_at").on(t.at)],
);
// Authentication-only tables. No reversible mailbox or raw OTP enters the profile database.
export const accountMail = table("account_mail", {
  owner: text()
    .primaryKey()
    .references(() => credentials.owner, { onDelete: "cascade" }),
  address_key: text().notNull().unique(),
  verified_at: num().notNull(),
});
export const mailCodes = table(
  "mail_codes",
  {
    ticket: text().primaryKey(),
    purpose: text().notNull(),
    address_key: text().notNull(),
    binding: text().notNull(),
    verifier: text().notNull(),
    expires: num().notNull(),
    attempts: num().notNull(),
  },
  (t) => [index("mail_code_expiry").on(t.expires)],
);
