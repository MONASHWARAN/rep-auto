import { 
  type User, 
  type InsertUser, 
  type Configuration, 
  type InsertConfiguration,
  type Report,
  type InsertReport,
  type SystemLog,
  type InsertSystemLog,
  type ApiStatus,
  type InsertApiStatus,
  type ReportTemplate,
  type InsertReportTemplate
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Configuration methods
  getConfiguration(id: string): Promise<Configuration | undefined>;
  getActiveConfiguration(): Promise<Configuration | undefined>;
  getAllConfigurations(): Promise<Configuration[]>;
  createConfiguration(config: InsertConfiguration): Promise<Configuration>;
  updateConfiguration(id: string, config: Partial<InsertConfiguration>): Promise<Configuration>;
  deleteConfiguration(id: string): Promise<void>;

  // Report methods
  getReport(id: string): Promise<Report | undefined>;
  getReports(limit?: number): Promise<Report[]>;
  getReportsByConfigId(configId: string): Promise<Report[]>;
  createReport(report: InsertReport): Promise<Report>;
  updateReport(id: string, report: Partial<InsertReport>): Promise<Report>;

  // System log methods
  getSystemLogs(limit?: number): Promise<SystemLog[]>;
  getSystemLogsByLevel(level: string, limit?: number): Promise<SystemLog[]>;
  createSystemLog(log: InsertSystemLog): Promise<SystemLog>;
  clearSystemLogs(): Promise<void>;

  // API status methods
  getApiStatus(service: string): Promise<ApiStatus | undefined>;
  getAllApiStatuses(): Promise<ApiStatus[]>;
  updateApiStatus(service: string, status: Partial<InsertApiStatus>): Promise<ApiStatus>;

  // Report template methods
  getReportTemplate(id: string): Promise<ReportTemplate | undefined>;
  getAllReportTemplates(): Promise<ReportTemplate[]>;
  getReportTemplatesByCategory(category: string): Promise<ReportTemplate[]>;
  createReportTemplate(template: InsertReportTemplate): Promise<ReportTemplate>;
  updateReportTemplate(id: string, template: Partial<InsertReportTemplate>): Promise<ReportTemplate>;
  deleteReportTemplate(id: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private configurations: Map<string, Configuration>;
  private reports: Map<string, Report>;
  private systemLogs: Map<string, SystemLog>;
  private apiStatuses: Map<string, ApiStatus>;
  private reportTemplates: Map<string, ReportTemplate>;

  constructor() {
    this.users = new Map();
    this.configurations = new Map();
    this.reports = new Map();
    this.systemLogs = new Map();
    this.apiStatuses = new Map();
    this.reportTemplates = new Map();

    // Initialize API statuses
    this.initializeApiStatuses();
    // Initialize default templates
    this.initializeDefaultTemplates();
  }

  private initializeApiStatuses() {
    const services = ['testrail', 'jira', 'quip', 'email'];
    services.forEach(service => {
      const status: ApiStatus = {
        id: randomUUID(),
        service,
        status: 'disconnected',
        lastSuccessfulCall: null,
        lastErrorMessage: null,
        responseTimeMs: null,
        updatedAt: new Date(),
      };
      this.apiStatuses.set(service, status);
    });
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  // Configuration methods
  async getConfiguration(id: string): Promise<Configuration | undefined> {
    return this.configurations.get(id);
  }

  async getActiveConfiguration(): Promise<Configuration | undefined> {
    return Array.from(this.configurations.values()).find(config => config.isActive);
  }

  async getAllConfigurations(): Promise<Configuration[]> {
    return Array.from(this.configurations.values());
  }

  async createConfiguration(config: InsertConfiguration): Promise<Configuration> {
    const id = randomUUID();
    const now = new Date();
    const configuration: Configuration = { 
      ...config, 
      id, 
      createdAt: now, 
      updatedAt: now 
    };
    this.configurations.set(id, configuration);
    return configuration;
  }

  async updateConfiguration(id: string, config: Partial<InsertConfiguration>): Promise<Configuration> {
    const existing = this.configurations.get(id);
    if (!existing) {
      throw new Error(`Configuration with id ${id} not found`);
    }
    const updated: Configuration = { 
      ...existing, 
      ...config, 
      updatedAt: new Date() 
    };
    this.configurations.set(id, updated);
    return updated;
  }

  async deleteConfiguration(id: string): Promise<void> {
    this.configurations.delete(id);
  }

  // Report methods
  async getReport(id: string): Promise<Report | undefined> {
    return this.reports.get(id);
  }

  async getReports(limit: number = 50): Promise<Report[]> {
    const reports = Array.from(this.reports.values())
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
    return reports.slice(0, limit);
  }

  async getReportsByConfigId(configId: string): Promise<Report[]> {
    return Array.from(this.reports.values())
      .filter(report => report.configurationId === configId)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async createReport(report: InsertReport): Promise<Report> {
    const id = randomUUID();
    const newReport: Report = { 
      ...report, 
      id, 
      createdAt: new Date() 
    };
    this.reports.set(id, newReport);
    return newReport;
  }

  async updateReport(id: string, report: Partial<InsertReport>): Promise<Report> {
    const existing = this.reports.get(id);
    if (!existing) {
      throw new Error(`Report with id ${id} not found`);
    }
    const updated: Report = { ...existing, ...report };
    this.reports.set(id, updated);
    return updated;
  }

  // System log methods
  async getSystemLogs(limit: number = 100): Promise<SystemLog[]> {
    const logs = Array.from(this.systemLogs.values())
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
    return logs.slice(0, limit);
  }

  async getSystemLogsByLevel(level: string, limit: number = 100): Promise<SystemLog[]> {
    const logs = Array.from(this.systemLogs.values())
      .filter(log => log.level === level)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
    return logs.slice(0, limit);
  }

  async createSystemLog(log: InsertSystemLog): Promise<SystemLog> {
    const id = randomUUID();
    const systemLog: SystemLog = { 
      ...log, 
      id, 
      createdAt: new Date() 
    };
    this.systemLogs.set(id, systemLog);
    return systemLog;
  }

  async clearSystemLogs(): Promise<void> {
    this.systemLogs.clear();
  }

  // API status methods
  async getApiStatus(service: string): Promise<ApiStatus | undefined> {
    return this.apiStatuses.get(service);
  }

  async getAllApiStatuses(): Promise<ApiStatus[]> {
    return Array.from(this.apiStatuses.values());
  }

  async updateApiStatus(service: string, status: Partial<InsertApiStatus>): Promise<ApiStatus> {
    const existing = this.apiStatuses.get(service);
    if (!existing) {
      throw new Error(`API status for service ${service} not found`);
    }
    const updated: ApiStatus = { 
      ...existing, 
      ...status, 
      updatedAt: new Date() 
    };
    this.apiStatuses.set(service, updated);
    return updated;
  }

  // Report template methods
  async getReportTemplate(id: string): Promise<ReportTemplate | undefined> {
    return this.reportTemplates.get(id);
  }

  async getAllReportTemplates(): Promise<ReportTemplate[]> {
    return Array.from(this.reportTemplates.values())
      .sort((a, b) => {
        // Default templates first, then by created date
        if (a.isDefault && !b.isDefault) return -1;
        if (!a.isDefault && b.isDefault) return 1;
        return new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime();
      });
  }

  async getReportTemplatesByCategory(category: string): Promise<ReportTemplate[]> {
    return Array.from(this.reportTemplates.values())
      .filter(template => template.category === category && template.isActive)
      .sort((a, b) => {
        if (a.isDefault && !b.isDefault) return -1;
        if (!a.isDefault && b.isDefault) return 1;
        return new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime();
      });
  }

  async createReportTemplate(template: InsertReportTemplate): Promise<ReportTemplate> {
    const id = randomUUID();
    const reportTemplate: ReportTemplate = { 
      ...template, 
      id, 
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.reportTemplates.set(id, reportTemplate);
    return reportTemplate;
  }

  async updateReportTemplate(id: string, template: Partial<InsertReportTemplate>): Promise<ReportTemplate> {
    const existing = this.reportTemplates.get(id);
    if (!existing) {
      throw new Error(`Report template ${id} not found`);
    }
    const updated: ReportTemplate = { 
      ...existing, 
      ...template, 
      updatedAt: new Date() 
    };
    this.reportTemplates.set(id, updated);
    return updated;
  }

  async deleteReportTemplate(id: string): Promise<void> {
    this.reportTemplates.delete(id);
  }

  private initializeDefaultTemplates() {
    const defaultTemplates = [
      {
        name: "Executive Summary",
        description: "High-level overview for executives and stakeholders",
        type: "default",
        category: "executive",
        isDefault: true,
        htmlTemplate: `
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { font-family: 'Segoe UI', sans-serif; margin: 0; padding: 20px; background: #f8f9fa; }
                .container { max-width: 800px; margin: 0 auto; background: white; border-radius: 8px; box-shadow: 0 2px 12px rgba(0,0,0,0.1); }
                .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 8px 8px 0 0; text-align: center; }
                .content { padding: 30px; }
                .metric-card { display: inline-block; background: #f8f9fa; padding: 20px; margin: 10px; border-radius: 8px; text-align: center; min-width: 140px; }
                .metric-value { font-size: 32px; font-weight: bold; color: #2563eb; }
                .metric-label { font-size: 14px; color: #6b7280; margin-top: 8px; }
                .summary { background: #e0f2fe; padding: 20px; border-radius: 6px; margin: 20px 0; }
                .footer { background: #f8f9fa; padding: 20px; text-align: center; border-radius: 0 0 8px 8px; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>QA Executive Summary</h1>
                    <p>{{reportDate}}</p>
                </div>
                <div class="content">
                    <div class="summary">
                        <h3>🎯 Key Highlights</h3>
                        <p><strong>Quality Score:</strong> {{qualityScore}}%</p>
                        <p><strong>Test Coverage:</strong> {{testCoverage}}%</p>
                        <p><strong>Critical Issues:</strong> {{criticalIssues}}</p>
                    </div>
                    <div style="text-align: center;">
                        <div class="metric-card">
                            <div class="metric-value">{{testPassRate}}%</div>
                            <div class="metric-label">Pass Rate</div>
                        </div>
                        <div class="metric-card">
                            <div class="metric-value">{{totalBugs}}</div>
                            <div class="metric-label">Open Issues</div>
                        </div>
                        <div class="metric-card">
                            <div class="metric-value">{{completedTasks}}</div>
                            <div class="metric-label">Completed</div>
                        </div>
                    </div>
                </div>
                <div class="footer">
                    <p>Generated automatically by QA Automation System</p>
                </div>
            </div>
        </body>
        </html>
        `,
        placeholders: ["reportDate", "qualityScore", "testCoverage", "criticalIssues", "testPassRate", "totalBugs", "completedTasks"],
      },
      {
        name: "Technical Details",
        description: "Detailed technical report for QA teams and developers",
        type: "default",
        category: "technical",
        isDefault: true,
        htmlTemplate: `
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { font-family: 'Segoe UI', sans-serif; margin: 0; padding: 20px; background: #f8f9fa; }
                .container { max-width: 900px; margin: 0 auto; background: white; border-radius: 8px; box-shadow: 0 2px 12px rgba(0,0,0,0.1); }
                .header { background: linear-gradient(135deg, #1e293b 0%, #475569 100%); color: white; padding: 30px; border-radius: 8px 8px 0 0; }
                .content { padding: 30px; }
                .section { margin-bottom: 30px; }
                .section h2 { color: #1e293b; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; }
                table { width: 100%; border-collapse: collapse; margin-top: 15px; }
                th, td { padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0; }
                th { background-color: #f8fafc; font-weight: 600; }
                .test-result { padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: 500; }
                .pass { background: #dcfce7; color: #166534; }
                .fail { background: #fef2f2; color: #dc2626; }
                .blocked { background: #fef3c7; color: #d97706; }
                .code { background: #f1f5f9; padding: 2px 4px; border-radius: 3px; font-family: monospace; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>Technical QA Report</h1>
                    <p>{{reportDate}} | Build: {{buildVersion}}</p>
                </div>
                <div class="content">
                    <div class="section">
                        <h2>📊 Test Execution Summary</h2>
                        <table>
                            <thead>
                                <tr>
                                    <th>Test Suite</th>
                                    <th>Executed</th>
                                    <th>Passed</th>
                                    <th>Failed</th>
                                    <th>Blocked</th>
                                    <th>Pass Rate</th>
                                </tr>
                            </thead>
                            <tbody>
                                {{testSuiteResults}}
                            </tbody>
                        </table>
                    </div>
                    <div class="section">
                        <h2>🐛 Defect Analysis</h2>
                        <table>
                            <thead>
                                <tr>
                                    <th>Issue ID</th>
                                    <th>Summary</th>
                                    <th>Priority</th>
                                    <th>Status</th>
                                    <th>Assignee</th>
                                </tr>
                            </thead>
                            <tbody>
                                {{defectList}}
                            </tbody>
                        </table>
                    </div>
                    <div class="section">
                        <h2>📈 Environment Details</h2>
                        <p><strong>Test Environment:</strong> {{testEnvironment}}</p>
                        <p><strong>Browser Coverage:</strong> {{browserCoverage}}</p>
                        <p><strong>API Version:</strong> <span class="code">{{apiVersion}}</span></p>
                    </div>
                </div>
            </div>
        </body>
        </html>
        `,
        placeholders: ["reportDate", "buildVersion", "testSuiteResults", "defectList", "testEnvironment", "browserCoverage", "apiVersion"],
      },
      {
        name: "Sprint Summary",
        description: "Agile sprint summary for sprint reviews and retrospectives",
        type: "default",
        category: "sprint",
        isDefault: true,
        htmlTemplate: `
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { font-family: 'Segoe UI', sans-serif; margin: 0; padding: 20px; background: #f8f9fa; }
                .container { max-width: 800px; margin: 0 auto; background: white; border-radius: 8px; box-shadow: 0 2px 12px rgba(0,0,0,0.1); }
                .header { background: linear-gradient(135deg, #059669 0%, #10b981 100%); color: white; padding: 30px; border-radius: 8px 8px 0 0; text-align: center; }
                .content { padding: 30px; }
                .sprint-info { background: #f0fdf4; padding: 20px; border-radius: 6px; border-left: 4px solid #22c55e; margin-bottom: 20px; }
                .metric-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 15px; margin: 20px 0; }
                .metric-card { background: #f8fafc; padding: 20px; border-radius: 8px; text-align: center; }
                .metric-value { font-size: 28px; font-weight: bold; color: #059669; }
                .metric-label { font-size: 14px; color: #6b7280; margin-top: 5px; }
                .story-list { list-style: none; padding: 0; }
                .story-item { padding: 10px; margin: 5px 0; background: #f8fafc; border-radius: 4px; border-left: 3px solid #22c55e; }
                .story-item.blocked { border-left-color: #f59e0b; }
                .story-item.failed { border-left-color: #ef4444; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>Sprint {{sprintNumber}} Summary</h1>
                    <p>{{sprintDates}}</p>
                </div>
                <div class="content">
                    <div class="sprint-info">
                        <h3>🎯 Sprint Goals</h3>
                        <p>{{sprintGoals}}</p>
                    </div>
                    <div class="metric-grid">
                        <div class="metric-card">
                            <div class="metric-value">{{completedStories}}</div>
                            <div class="metric-label">Completed Stories</div>
                        </div>
                        <div class="metric-card">
                            <div class="metric-value">{{testCoverage}}%</div>
                            <div class="metric-label">Test Coverage</div>
                        </div>
                        <div class="metric-card">
                            <div class="metric-value">{{velocityPoints}}</div>
                            <div class="metric-label">Velocity Points</div>
                        </div>
                        <div class="metric-card">
                            <div class="metric-value">{{defectLeakage}}</div>
                            <div class="metric-label">Defect Leakage</div>
                        </div>
                    </div>
                    <div class="section">
                        <h3>📋 User Stories Status</h3>
                        <ul class="story-list">
                            {{userStoriesList}}
                        </ul>
                    </div>
                    <div class="section">
                        <h3>🔍 Quality Metrics</h3>
                        <p><strong>Regression Test Pass Rate:</strong> {{regressionPassRate}}%</p>
                        <p><strong>Code Review Coverage:</strong> {{codeReviewCoverage}}%</p>
                        <p><strong>Automated Test Ratio:</strong> {{automatedTestRatio}}%</p>
                    </div>
                </div>
            </div>
        </body>
        </html>
        `,
        placeholders: ["sprintNumber", "sprintDates", "sprintGoals", "completedStories", "testCoverage", "velocityPoints", "defectLeakage", "userStoriesList", "regressionPassRate", "codeReviewCoverage", "automatedTestRatio"],
      }
    ];

    defaultTemplates.forEach(async (template) => {
      const reportTemplate: ReportTemplate = {
        ...template,
        id: randomUUID(),
        isActive: true,
        createdBy: "system",
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      this.reportTemplates.set(reportTemplate.id, reportTemplate);
    });
  }
}

export const storage = new MemStorage();
