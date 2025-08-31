import cron from 'node-cron';
import { storage } from '../storage';
import { testRailService } from './testrail';
import { jiraService } from './jira';
import { quipService } from './quip';
import { emailService } from './email';

export class SchedulerService {
  private scheduledTask: cron.ScheduledTask | null = null;

  async startScheduler() {
    const config = await storage.getActiveConfiguration();
    if (!config) {
      await storage.createSystemLog({
        level: 'warning',
        source: 'scheduler',
        message: 'No active configuration found, scheduler not started',
        metadata: {},
      });
      return;
    }

    if (this.scheduledTask) {
      this.scheduledTask.stop();
    }

    // Convert time and frequency to cron expression
    const cronExpression = this.buildCronExpression(config.scheduleTime, config.scheduleFrequency, config.businessDaysOnly);
    
    this.scheduledTask = cron.schedule(cronExpression, async () => {
      await this.executeScheduledReport(config.id);
    }, {
      scheduled: true,
      timezone: "America/New_York"
    });

    await storage.createSystemLog({
      level: 'info',
      source: 'scheduler',
      message: `Scheduler started with expression: ${cronExpression}`,
      metadata: { 
        frequency: config.scheduleFrequency, 
        time: config.scheduleTime,
        businessDaysOnly: config.businessDaysOnly 
      },
    });
  }

  private buildCronExpression(time: string, frequency: string, businessDaysOnly: boolean): string {
    const [hour, minute] = time.split(':').map(Number);
    
    switch (frequency) {
      case 'daily':
        return businessDaysOnly 
          ? `${minute} ${hour} * * 1-5` // Monday to Friday
          : `${minute} ${hour} * * *`;   // Every day
      case 'weekly':
        return `${minute} ${hour} * * 1`; // Every Monday
      case 'bi-weekly':
        return `${minute} ${hour} * * 1/2`; // Every other Monday
      case 'monthly':
        return `${minute} ${hour} 1 * *`; // First day of month
      default:
        return `${minute} ${hour} * * 1-5`; // Default to weekdays
    }
  }

  async executeScheduledReport(configId: string): Promise<void> {
    await storage.createSystemLog({
      level: 'info',
      source: 'scheduler',
      message: 'Starting scheduled report generation',
      metadata: { configId },
    });

    await this.generateAndSendReport(configId, 'scheduled');
  }

  async generateAndSendReport(configId: string, type: 'manual' | 'scheduled' = 'manual'): Promise<string> {
    const config = await storage.getConfiguration(configId);
    if (!config) {
      throw new Error('Configuration not found');
    }

    const reportId = await storage.createReport({
      configurationId: configId,
      status: 'pending',
      type,
      data: null,
      emailStatus: 'pending',
      errorMessage: null,
      recipientCount: config.emailRecipients?.split(',').length || 0,
      executionTimeMs: null,
    });

    const startTime = Date.now();

    try {
      // Initialize services
      if (config.testrailUrl && config.testrailApiKey) {
        await testRailService.initialize({
          url: config.testrailUrl,
          username: config.testrailUsername || '',
          apiKey: config.testrailApiKey,
          projectId: config.testrailProjectId || '',
        });
      }

      if (config.jiraUrl && config.jiraApiKey) {
        await jiraService.initialize({
          url: config.jiraUrl,
          username: config.jiraUsername || '',
          apiKey: config.jiraApiKey,
          projectKey: config.jiraProjectKey || '',
          jqlQuery: config.jiraJqlQuery || '',
        });
      }

      if (config.quipAccessToken) {
        await quipService.initialize({
          accessToken: config.quipAccessToken,
          folderId: config.quipFolderId || undefined,
          documentIds: config.quipDocumentIds?.split(',').map(id => id.trim()) || [],
        });
      }

      // Collect data with retry logic
      const reportData: any = {
        testRail: null,
        jira: null,
        quip: null,
        generatedAt: new Date(),
      };

      // Fetch TestRail data
      if (config.testrailUrl) {
        reportData.testRail = await this.retryOperation(
          () => testRailService.getTestResults(),
          config.maxRetryAttempts,
          config.retryDelaySeconds * 1000
        );
      }

      // Fetch Jira data
      if (config.jiraUrl) {
        reportData.jira = await this.retryOperation(
          () => jiraService.getIssues(config.jiraJqlQuery),
          config.maxRetryAttempts,
          config.retryDelaySeconds * 1000
        );
      }

      // Fetch Quip data
      if (config.quipAccessToken) {
        reportData.quip = await this.retryOperation(
          () => quipService.getDocuments(),
          config.maxRetryAttempts,
          config.retryDelaySeconds * 1000
        );
      }

      // Send email
      if (config.emailSender && config.microsoftClientId) {
        await emailService.initialize({
          sender: config.emailSender,
          recipients: config.emailRecipients?.split(',').map(email => email.trim()) || [],
          clientId: config.microsoftClientId,
          clientSecret: config.microsoftClientSecret || '',
          tenantId: config.microsoftTenantId || '',
        });

        await emailService.sendReport(reportData);
      }

      const executionTime = Date.now() - startTime;

      await storage.updateReport(reportId.id, {
        status: 'success',
        data: reportData,
        emailStatus: 'sent',
        executionTimeMs: executionTime,
      });

      await storage.createSystemLog({
        level: 'info',
        source: 'scheduler',
        message: `Report generated and sent successfully in ${executionTime}ms`,
        metadata: { reportId: reportId.id, type, executionTime },
      });

      return reportId.id;

    } catch (error: any) {
      const executionTime = Date.now() - startTime;

      await storage.updateReport(reportId.id, {
        status: 'failed',
        emailStatus: 'failed',
        errorMessage: error.message,
        executionTimeMs: executionTime,
      });

      await storage.createSystemLog({
        level: 'error',
        source: 'scheduler',
        message: `Report generation failed: ${error.message}`,
        metadata: { reportId: reportId.id, type, error: error.toString() },
      });

      if (config.notifyOnFailure) {
        // Send failure notification email if configured
        try {
          await this.sendFailureNotification(config, error.message);
        } catch (notifyError: any) {
          await storage.createSystemLog({
            level: 'error',
            source: 'scheduler',
            message: `Failed to send failure notification: ${notifyError.message}`,
            metadata: { error: notifyError.toString() },
          });
        }
      }

      throw error;
    }
  }

  private async retryOperation<T>(
    operation: () => Promise<T>,
    maxAttempts: number,
    delayMs: number
  ): Promise<T> {
    let lastError: Error;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error: any) {
        lastError = error;
        
        if (attempt < maxAttempts) {
          await storage.createSystemLog({
            level: 'warning',
            source: 'scheduler',
            message: `Operation failed, retrying in ${delayMs/1000}s (attempt ${attempt}/${maxAttempts})`,
            metadata: { error: error.toString(), attempt, maxAttempts },
          });
          
          await new Promise(resolve => setTimeout(resolve, delayMs));
        }
      }
    }

    throw lastError!;
  }

  private async sendFailureNotification(config: any, errorMessage: string): Promise<void> {
    // Implementation for failure notification email
    // This would use a simplified email template to notify of failures
  }

  async stopScheduler(): Promise<void> {
    if (this.scheduledTask) {
      this.scheduledTask.stop();
      this.scheduledTask = null;
      
      await storage.createSystemLog({
        level: 'info',
        source: 'scheduler',
        message: 'Scheduler stopped',
        metadata: {},
      });
    }
  }

  async getNextScheduledTime(): Promise<Date | null> {
    const config = await storage.getActiveConfiguration();
    if (!config) return null;

    // Calculate next run time based on cron expression
    const now = new Date();
    const [hour, minute] = config.scheduleTime.split(':').map(Number);
    
    const next = new Date(now);
    next.setHours(hour, minute, 0, 0);
    
    // If time has passed today, move to next occurrence
    if (next <= now) {
      switch (config.scheduleFrequency) {
        case 'daily':
          next.setDate(next.getDate() + 1);
          if (config.businessDaysOnly && next.getDay() === 6) { // Saturday
            next.setDate(next.getDate() + 2); // Move to Monday
          } else if (config.businessDaysOnly && next.getDay() === 0) { // Sunday
            next.setDate(next.getDate() + 1); // Move to Monday
          }
          break;
        case 'weekly':
          next.setDate(next.getDate() + 7);
          break;
        case 'bi-weekly':
          next.setDate(next.getDate() + 14);
          break;
        case 'monthly':
          next.setMonth(next.getMonth() + 1, 1);
          break;
      }
    }

    return next;
  }
}

export const schedulerService = new SchedulerService();
