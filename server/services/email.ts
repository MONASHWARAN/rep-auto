import axios from 'axios';
import { storage } from '../storage';

interface EmailConfig {
  sender: string;
  recipients: string[];
  clientId: string;
  clientSecret: string;
  tenantId: string;
}

interface ReportData {
  testRail: any;
  jira: any;
  quip: any;
  generatedAt: Date;
}

export class EmailService {
  private config: EmailConfig | null = null;
  private accessToken: string | null = null;

  async initialize(config: EmailConfig) {
    this.config = config;
    await this.getAccessToken();
  }

  private async getAccessToken(): Promise<string> {
    if (!this.config) {
      throw new Error('Email service not configured');
    }

    try {
      const response = await axios.post(
        `https://login.microsoftonline.com/${this.config.tenantId}/oauth2/v2.0/token`,
        new URLSearchParams({
          client_id: this.config.clientId,
          client_secret: this.config.clientSecret,
          scope: 'https://graph.microsoft.com/.default',
          grant_type: 'client_credentials',
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          timeout: 10000,
        }
      );

      this.accessToken = response.data.access_token;
      
      await storage.updateApiStatus('email', {
        status: 'connected',
        lastSuccessfulCall: new Date(),
        lastErrorMessage: null,
      });

      return this.accessToken;
    } catch (error: any) {
      await storage.updateApiStatus('email', {
        status: 'error',
        lastErrorMessage: error.message,
      });

      await storage.createSystemLog({
        level: 'error',
        source: 'email',
        message: `Failed to get Microsoft Graph access token: ${error.message}`,
        metadata: { error: error.toString() },
      });

      throw error;
    }
  }

  private generateEmailTemplate(data: ReportData): string {
    const { testRail, jira, quip, generatedAt } = data;
    
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 20px; background-color: #f5f5f5; }
            .container { max-width: 800px; margin: 0 auto; background-color: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 8px 8px 0 0; }
            .content { padding: 30px; }
            .section { margin-bottom: 30px; }
            .metric-card { display: inline-block; background: #f8f9fa; padding: 20px; margin: 10px; border-radius: 6px; text-align: center; min-width: 120px; }
            .metric-value { font-size: 24px; font-weight: bold; color: #333; }
            .metric-label { font-size: 12px; color: #666; margin-top: 5px; }
            .pass-rate { color: #28a745; }
            .fail-rate { color: #dc3545; }
            .warning-rate { color: #ffc107; }
            .footer { background: #f8f9fa; padding: 20px; border-radius: 0 0 8px 8px; text-align: center; font-size: 12px; color: #666; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            th, td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
            th { background-color: #f8f9fa; font-weight: 600; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>Daily QA Report</h1>
                <p>Generated on ${generatedAt.toLocaleDateString('en-US', { 
                  weekday: 'long', 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}</p>
            </div>
            
            <div class="content">
                <div class="section">
                    <h2>📊 Test Execution Summary (TestRail)</h2>
                    <div style="text-align: center;">
                        <div class="metric-card">
                            <div class="metric-value pass-rate">${testRail?.passed || 0}</div>
                            <div class="metric-label">Passed</div>
                        </div>
                        <div class="metric-card">
                            <div class="metric-value fail-rate">${testRail?.failed || 0}</div>
                            <div class="metric-label">Failed</div>
                        </div>
                        <div class="metric-card">
                            <div class="metric-value warning-rate">${testRail?.blocked || 0}</div>
                            <div class="metric-label">Blocked</div>
                        </div>
                        <div class="metric-card">
                            <div class="metric-value">${testRail?.totalCases || 0}</div>
                            <div class="metric-label">Total Cases</div>
                        </div>
                    </div>
                    <p><strong>Pass Rate:</strong> <span class="pass-rate">${testRail?.passRate || 0}%</span></p>
                </div>

                <div class="section">
                    <h2>🐛 Issue Tracking Summary (Jira)</h2>
                    <div style="text-align: center;">
                        <div class="metric-card">
                            <div class="metric-value fail-rate">${jira?.openBugs || 0}</div>
                            <div class="metric-label">Open Bugs</div>
                        </div>
                        <div class="metric-card">
                            <div class="metric-value warning-rate">${jira?.inProgress || 0}</div>
                            <div class="metric-label">In Progress</div>
                        </div>
                        <div class="metric-card">
                            <div class="metric-value pass-rate">${jira?.completed || 0}</div>
                            <div class="metric-label">Completed</div>
                        </div>
                        <div class="metric-card">
                            <div class="metric-value">${jira?.totalIssues || 0}</div>
                            <div class="metric-label">Total Issues</div>
                        </div>
                    </div>
                </div>

                <div class="section">
                    <h2>📝 Documentation Status (Quip)</h2>
                    <p><strong>Documents Monitored:</strong> ${quip?.documentsAccessed || 0}</p>
                    ${quip?.documents?.length > 0 ? `
                    <table>
                        <thead>
                            <tr>
                                <th>Document</th>
                                <th>Last Modified</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${quip.documents.map((doc: any) => `
                                <tr>
                                    <td>${doc.title}</td>
                                    <td>${new Date(doc.lastModified).toLocaleDateString()}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                    ` : '<p>No documents available</p>'}
                </div>
            </div>
            
            <div class="footer">
                <p>This report was generated automatically by the QA Automation System.</p>
                <p>For questions or issues, please contact the QA team.</p>
            </div>
        </div>
    </body>
    </html>
    `;
  }

  async sendEmail(params: { 
    sender: string; 
    recipients: string[]; 
    subject: string; 
    htmlContent: string; 
    clientId: string; 
    clientSecret: string; 
    tenantId: string; 
  }): Promise<boolean> {
    // Temporarily initialize for this test
    await this.initialize({
      sender: params.sender,
      recipients: params.recipients,
      clientId: params.clientId,
      clientSecret: params.clientSecret,
      tenantId: params.tenantId,
    });

    if (!this.accessToken) {
      throw new Error('Failed to authenticate with Microsoft Graph');
    }

    const startTime = Date.now();

    try {
      const response = await axios.post(
        `https://graph.microsoft.com/v1.0/users/${params.sender}/sendMail`,
        {
          message: {
            subject: params.subject,
            body: {
              contentType: 'HTML',
              content: params.htmlContent,
            },
            toRecipients: params.recipients.map((email: string) => ({
              emailAddress: { address: email.trim() },
            })),
          },
        },
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
          timeout: 30000,
        }
      );

      const responseTime = Date.now() - startTime;
      
      await storage.updateApiStatus('email', {
        status: 'connected',
        lastSuccessfulCall: new Date(),
        responseTimeMs: responseTime,
      });

      return true;
    } catch (error: any) {
      await storage.updateApiStatus('email', {
        status: 'error',
        lastErrorMessage: error.message,
      });

      throw error;
    }
  }

  async sendReport(reportData: ReportData): Promise<boolean> {
    if (!this.config || !this.accessToken) {
      throw new Error('Email service not configured or authenticated');
    }

    try {
      const startTime = Date.now();
      const htmlContent = this.generateEmailTemplate(reportData);
      const subject = `Daily QA Report - ${reportData.generatedAt.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        year: 'numeric'
      })}`;

      const emailData = {
        message: {
          subject,
          body: {
            contentType: 'HTML',
            content: htmlContent,
          },
          toRecipients: this.config.recipients.map(email => ({
            emailAddress: { address: email.trim() }
          })),
        },
        saveToSentItems: true,
      };

      const response = await axios.post(
        `https://graph.microsoft.com/v1.0/users/${this.config.sender}/sendMail`,
        emailData,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
          timeout: 30000,
        }
      );

      const responseTime = Date.now() - startTime;
      
      await storage.updateApiStatus('email', {
        status: 'connected',
        lastSuccessfulCall: new Date(),
        responseTimeMs: responseTime,
      });

      await storage.createSystemLog({
        level: 'info',
        source: 'email',
        message: `Successfully sent report email to ${this.config.recipients.length} recipients`,
        metadata: { 
          subject, 
          recipientCount: this.config.recipients.length,
          responseTimeMs: responseTime 
        },
      });

      return true;
    } catch (error: any) {
      // Handle token expiration
      if (error.response?.status === 401) {
        try {
          await this.getAccessToken();
          return await this.sendReport(reportData); // Retry once
        } catch (tokenError) {
          // Token refresh failed
        }
      }

      await storage.updateApiStatus('email', {
        status: 'error',
        lastErrorMessage: error.message,
      });

      await storage.createSystemLog({
        level: 'error',
        source: 'email',
        message: `Failed to send report email: ${error.message}`,
        metadata: { error: error.toString() },
      });

      throw error;
    }
  }
}

export const emailService = new EmailService();
