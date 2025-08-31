import axios from 'axios';
import { storage } from '../storage';

interface JiraConfig {
  url: string;
  username: string;
  apiKey: string;
  projectKey: string;
  jqlQuery?: string;
}

interface JiraIssue {
  id: string;
  key: string;
  fields: {
    summary: string;
    status: {
      name: string;
    };
    priority: {
      name: string;
    };
    issuetype: {
      name: string;
    };
    assignee?: {
      displayName: string;
    };
    created: string;
    updated: string;
  };
}

interface JiraSummary {
  totalIssues: number;
  openBugs: number;
  inProgress: number;
  completed: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export class JiraService {
  private config: JiraConfig | null = null;

  async initialize(config: JiraConfig) {
    this.config = config;
    await this.testConnection();
  }

  async testConnection(): Promise<boolean> {
    if (!this.config) {
      throw new Error('Jira not configured');
    }

    try {
      const startTime = Date.now();
      const response = await axios.get(`${this.config.url}/rest/api/3/myself`, {
        auth: {
          username: this.config.username,
          password: this.config.apiKey,
        },
        timeout: 10000,
      });

      const responseTime = Date.now() - startTime;
      
      await storage.updateApiStatus('jira', {
        status: 'connected',
        lastSuccessfulCall: new Date(),
        lastErrorMessage: null,
        responseTimeMs: responseTime,
      });

      await storage.createSystemLog({
        level: 'info',
        source: 'jira',
        message: `Successfully connected to Jira API (${responseTime}ms)`,
        metadata: { user: response.data.displayName },
      });

      return true;
    } catch (error: any) {
      await storage.updateApiStatus('jira', {
        status: 'error',
        lastErrorMessage: error.message,
      });

      await storage.createSystemLog({
        level: 'error',
        source: 'jira',
        message: `Failed to connect to Jira API: ${error.message}`,
        metadata: { error: error.toString() },
      });

      throw error;
    }
  }

  async getIssues(jqlQuery?: string): Promise<JiraSummary> {
    if (!this.config) {
      throw new Error('Jira not configured');
    }

    const query = jqlQuery || this.config.jqlQuery || `project = ${this.config.projectKey} AND status != Closed`;

    try {
      const startTime = Date.now();
      
      const response = await axios.get(`${this.config.url}/rest/api/3/search`, {
        params: {
          jql: query,
          maxResults: 1000,
          fields: 'summary,status,priority,issuetype,assignee,created,updated',
        },
        auth: {
          username: this.config.username,
          password: this.config.apiKey,
        },
        timeout: 15000,
      });

      const issues: JiraIssue[] = response.data.issues;
      
      const summary: JiraSummary = {
        totalIssues: issues.length,
        openBugs: 0,
        inProgress: 0,
        completed: 0,
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
      };

      issues.forEach(issue => {
        // Count by status
        const status = issue.fields.status.name.toLowerCase();
        if (issue.fields.issuetype.name.toLowerCase() === 'bug' && 
            (status.includes('open') || status.includes('new') || status.includes('todo'))) {
          summary.openBugs++;
        } else if (status.includes('progress') || status.includes('development') || status.includes('review')) {
          summary.inProgress++;
        } else if (status.includes('done') || status.includes('resolved') || status.includes('closed')) {
          summary.completed++;
        }

        // Count by priority
        const priority = issue.fields.priority.name.toLowerCase();
        if (priority.includes('critical') || priority.includes('highest')) {
          summary.critical++;
        } else if (priority.includes('high')) {
          summary.high++;
        } else if (priority.includes('medium')) {
          summary.medium++;
        } else if (priority.includes('low') || priority.includes('lowest')) {
          summary.low++;
        }
      });

      const responseTime = Date.now() - startTime;
      
      await storage.updateApiStatus('jira', {
        status: 'connected',
        lastSuccessfulCall: new Date(),
        responseTimeMs: responseTime,
      });

      await storage.createSystemLog({
        level: 'info',
        source: 'jira',
        message: `Successfully fetched ${issues.length} issues from project ${this.config.projectKey}`,
        metadata: { summary, responseTimeMs: responseTime },
      });

      return summary;
    } catch (error: any) {
      await storage.updateApiStatus('jira', {
        status: 'error',
        lastErrorMessage: error.message,
      });

      await storage.createSystemLog({
        level: 'error',
        source: 'jira',
        message: `Failed to fetch Jira issues: ${error.message}`,
        metadata: { error: error.toString() },
      });

      throw error;
    }
  }
}

export const jiraService = new JiraService();
