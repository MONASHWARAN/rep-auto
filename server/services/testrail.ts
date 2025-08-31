import axios from 'axios';
import { storage } from '../storage';

interface TestRailConfig {
  url: string;
  username: string;
  apiKey: string;
  projectId: string;
}

interface TestCaseResult {
  case_id: number;
  status_id: number;
  comment: string;
  version: string;
  created_on: string;
}

interface TestRailSummary {
  totalCases: number;
  passed: number;
  failed: number;
  blocked: number;
  untested: number;
  passRate: number;
}

export class TestRailService {
  private config: TestRailConfig | null = null;

  async initialize(config: TestRailConfig) {
    this.config = config;
    await this.testConnection();
  }

  async testConnection(): Promise<boolean> {
    if (!this.config) {
      throw new Error('TestRail not configured');
    }

    try {
      const startTime = Date.now();
      const response = await axios.get(`${this.config.url}/index.php?/api/v2/get_projects`, {
        auth: {
          username: this.config.username,
          password: this.config.apiKey,
        },
        timeout: 10000,
      });

      const responseTime = Date.now() - startTime;
      
      await storage.updateApiStatus('testrail', {
        status: 'connected',
        lastSuccessfulCall: new Date(),
        lastErrorMessage: null,
        responseTimeMs: responseTime,
      });

      await storage.createSystemLog({
        level: 'info',
        source: 'testrail',
        message: `Successfully connected to TestRail API (${responseTime}ms)`,
        metadata: { projectCount: response.data.length },
      });

      return true;
    } catch (error: any) {
      await storage.updateApiStatus('testrail', {
        status: 'error',
        lastErrorMessage: error.message,
      });

      await storage.createSystemLog({
        level: 'error',
        source: 'testrail',
        message: `Failed to connect to TestRail API: ${error.message}`,
        metadata: { error: error.toString() },
      });

      throw error;
    }
  }

  async getTestResults(projectId?: string): Promise<TestRailSummary> {
    if (!this.config) {
      throw new Error('TestRail not configured');
    }

    const pid = projectId || this.config.projectId;

    try {
      const startTime = Date.now();
      
      // Get test runs for the project
      const runsResponse = await axios.get(`${this.config.url}/index.php?/api/v2/get_runs/${pid}`, {
        auth: {
          username: this.config.username,
          password: this.config.apiKey,
        },
        timeout: 15000,
      });

      let summary: TestRailSummary = {
        totalCases: 0,
        passed: 0,
        failed: 0,
        blocked: 0,
        untested: 0,
        passRate: 0,
      };

      // Get results from recent runs
      const recentRuns = runsResponse.data.slice(0, 5); // Last 5 runs
      
      for (const run of recentRuns) {
        const resultsResponse = await axios.get(`${this.config.url}/index.php?/api/v2/get_results_for_run/${run.id}`, {
          auth: {
            username: this.config.username,
            password: this.config.apiKey,
          },
          timeout: 15000,
        });

        const results = resultsResponse.data;
        summary.totalCases += results.length;

        results.forEach((result: TestCaseResult) => {
          switch (result.status_id) {
            case 1: summary.passed++; break;    // Passed
            case 2: summary.blocked++; break;   // Blocked
            case 3: summary.untested++; break;  // Untested
            case 4: summary.untested++; break;  // Retest
            case 5: summary.failed++; break;    // Failed
          }
        });
      }

      summary.passRate = summary.totalCases > 0 ? 
        Math.round((summary.passed / summary.totalCases) * 100 * 10) / 10 : 0;

      const responseTime = Date.now() - startTime;
      
      await storage.updateApiStatus('testrail', {
        status: 'connected',
        lastSuccessfulCall: new Date(),
        responseTimeMs: responseTime,
      });

      await storage.createSystemLog({
        level: 'info',
        source: 'testrail',
        message: `Successfully fetched ${summary.totalCases} test results from project ${pid}`,
        metadata: { summary, responseTimeMs: responseTime },
      });

      return summary;
    } catch (error: any) {
      await storage.updateApiStatus('testrail', {
        status: 'error',
        lastErrorMessage: error.message,
      });

      await storage.createSystemLog({
        level: 'error',
        source: 'testrail',
        message: `Failed to fetch TestRail data: ${error.message}`,
        metadata: { error: error.toString() },
      });

      throw error;
    }
  }
}

export const testRailService = new TestRailService();
