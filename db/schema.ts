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
