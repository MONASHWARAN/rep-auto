import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, json, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const configurations = pgTable("configurations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  testrailUrl: text("testrail_url"),
  testrailUsername: text("testrail_username"),
  testrailApiKey: text("testrail_api_key"),
  testrailProjectId: text("testrail_project_id"),
  jiraUrl: text("jira_url"),
  jiraUsername: text("jira_username"),
  jiraApiKey: text("jira_api_key"),
  jiraProjectKey: text("jira_project_key"),
  jiraJqlQuery: text("jira_jql_query"),
  quipAccessToken: text("quip_access_token"),
  quipFolderId: text("quip_folder_id"),
  quipDocumentIds: text("quip_document_ids"),
  emailSender: text("email_sender"),
  emailRecipients: text("email_recipients"),
  microsoftClientId: text("microsoft_client_id"),
  microsoftClientSecret: text("microsoft_client_secret"),
  microsoftTenantId: text("microsoft_tenant_id"),
  scheduleFrequency: text("schedule_frequency").default("daily"),
  scheduleTime: text("schedule_time").default("08:00"),
  includeCharts: boolean("include_charts").default(true),
  businessDaysOnly: boolean("business_days_only").default(true),
  maxRetryAttempts: integer("max_retry_attempts").default(3),
  retryDelaySeconds: integer("retry_delay_seconds").default(30),
  notifyOnFailure: boolean("notify_on_failure").default(true),
  dateRangeDays: integer("date_range_days").default(7),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const reports = pgTable("reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  configurationId: varchar("configuration_id").references(() => configurations.id),
  status: text("status").notNull(), // 'success', 'failed', 'pending'
  type: text("type").notNull(), // 'manual', 'scheduled'
  data: json("data"), // Report data from APIs
  emailStatus: text("email_status"), // 'sent', 'failed', 'pending'
  errorMessage: text("error_message"),
  recipientCount: integer("recipient_count"),
  executionTimeMs: integer("execution_time_ms"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const systemLogs = pgTable("system_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  level: text("level").notNull(), // 'info', 'warning', 'error'
  source: text("source").notNull(), // 'testrail', 'jira', 'quip', 'email', 'scheduler'
  message: text("message").notNull(),
  metadata: json("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const apiStatus = pgTable("api_status", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  service: text("service").notNull().unique(), // 'testrail', 'jira', 'quip', 'email'
  status: text("status").notNull(), // 'connected', 'disconnected', 'error'
  lastSuccessfulCall: timestamp("last_successful_call"),
  lastErrorMessage: text("last_error_message"),
  responseTimeMs: integer("response_time_ms"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const reportTemplates = pgTable("report_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  type: text("type").notNull(), // 'default', 'custom', 'imported'
  category: text("category").notNull(), // 'executive', 'technical', 'sprint', 'custom'
  htmlTemplate: text("html_template").notNull(),
  placeholders: json("placeholders"), // Array of placeholder variables like {{testPass}}, {{jiraBugs}}
  isActive: boolean("is_active").default(true),
  isDefault: boolean("is_default").default(false),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertConfigurationSchema = createInsertSchema(configurations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertReportSchema = createInsertSchema(reports).omit({
  id: true,
  createdAt: true,
});

export const insertSystemLogSchema = createInsertSchema(systemLogs).omit({
  id: true,
  createdAt: true,
});

export const insertApiStatusSchema = createInsertSchema(apiStatus).omit({
  id: true,
  updatedAt: true,
});

export const insertReportTemplateSchema = createInsertSchema(reportTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type Configuration = typeof configurations.$inferSelect;
export type InsertConfiguration = z.infer<typeof insertConfigurationSchema>;
export type Report = typeof reports.$inferSelect;
export type InsertReport = z.infer<typeof insertReportSchema>;
export type SystemLog = typeof systemLogs.$inferSelect;
export type InsertSystemLog = z.infer<typeof insertSystemLogSchema>;
export type ApiStatus = typeof apiStatus.$inferSelect;
export type InsertApiStatus = z.infer<typeof insertApiStatusSchema>;
export type ReportTemplate = typeof reportTemplates.$inferSelect;
export type InsertReportTemplate = z.infer<typeof insertReportTemplateSchema>;
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});
