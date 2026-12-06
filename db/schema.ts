import { sqliteTable,text,integer,uniqueIndex } from "drizzle-orm/sqlite-core";
export const clinics=sqliteTable("clinics",{mapUrl:text(),id:text().primaryKey(),owner:text().notNull().unique(),name:text().notNull(),address:text().notNull(),invite:text().notNull().unique(),city:text().notNull().default("Астана")});
export const doctors=sqliteTable("doctors",{original:text(),outfit:text(),removed:integer().notNull().default(0),portrait:text(),photoVersion:text(),education:text(),experience:integer(),id:text().primaryKey(),owner:text().notNull().unique(),name:text().notNull(),specialty:text().notNull(),clinic:text(),address:text().notNull(),price:integer().notNull(),city:text().notNull().default("Астана")});
export const slots=sqliteTable("slots",{id:text().primaryKey(),doctor:text().notNull(),time:text().notNull()},t=>[uniqueIndex("doctor_time").on(t.doctor,t.time)]);
export const visits=sqliteTable("visits",{id:text().primaryKey(),slot:text().notNull(),patient:text().notNull(),name:text().notNull(),status:text().notNull(),price:integer().notNull(),clinic:text()});
export const requests=sqliteTable("requests",{expiresAt:integer(),id:text().primaryKey(),patient:text().notNull(),service:text().notNull(),budget:integer().notNull(),status:text().notNull(),city:text().notNull().default("Астана")});
export const offers=sqliteTable("offers",{id:text().primaryKey(),request:text().notNull(),doctor:text().notNull(),slot:text().notNull(),price:integer().notNull()},t=>[uniqueIndex("request_doctor").on(t.request,t.doctor)]);

export const patientConsents = sqliteTable('patient_consents', {
  record: text().primaryKey(),
  patient: text().notNull(),
  action: text().notNull(),
  edition: text().notNull(),
  acceptedAt: text().notNull()
});

export const accounts = sqliteTable('accounts', {
  google_name:text(), google_email:text(),
  avatar:text().notNull().default('0-0-0'),
  id:text().primaryKey(), login:text().notNull().unique(), salt:text().notNull(), hash:text().notNull()
});
export const sessions = sqliteTable('sessions', {
  token:text().primaryKey(), account:text().notNull(), expires:integer().notNull()
});
export const authLimits = sqliteTable('auth_limits', {
  bucket:text().primaryKey(), attempts:integer().notNull(), expires:integer().notNull()
});
