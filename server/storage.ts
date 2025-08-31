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
  type InsertApiStatus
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
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private configurations: Map<string, Configuration>;
  private reports: Map<string, Report>;
  private systemLogs: Map<string, SystemLog>;
  private apiStatuses: Map<string, ApiStatus>;

  constructor() {
    this.users = new Map();
    this.configurations = new Map();
    this.reports = new Map();
    this.systemLogs = new Map();
    this.apiStatuses = new Map();

    // Initialize API statuses
    this.initializeApiStatuses();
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
}

export const storage = new MemStorage();
