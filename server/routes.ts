import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { schedulerService } from "./services/scheduler";
import { testRailService } from "./services/testrail";
import { jiraService } from "./services/jira";
import { quipService } from "./services/quip";
import { emailService } from "./services/email";
import { insertConfigurationSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Start the scheduler
  await schedulerService.startScheduler();

  // Configuration routes
  app.get("/api/configurations", async (req, res) => {
    try {
      const configurations = await storage.getAllConfigurations();
      res.json(configurations);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/configurations/active", async (req, res) => {
    try {
      const config = await storage.getActiveConfiguration();
      res.json(config);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/configurations", async (req, res) => {
    try {
      const validatedData = insertConfigurationSchema.parse(req.body);
      
      // Deactivate other configurations if this one is active
      if (validatedData.isActive) {
        const allConfigs = await storage.getAllConfigurations();
        for (const config of allConfigs) {
          if (config.isActive) {
            await storage.updateConfiguration(config.id, { isActive: false });
          }
        }
      }

      const configuration = await storage.createConfiguration(validatedData);
      
      // Restart scheduler with new configuration
      if (configuration.isActive) {
        await schedulerService.stopScheduler();
        await schedulerService.startScheduler();
      }

      res.status(201).json(configuration);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.put("/api/configurations/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = insertConfigurationSchema.partial().parse(req.body);
      
      // Deactivate other configurations if this one is being activated
      if (validatedData.isActive) {
        const allConfigs = await storage.getAllConfigurations();
        for (const config of allConfigs) {
          if (config.isActive && config.id !== id) {
            await storage.updateConfiguration(config.id, { isActive: false });
          }
        }
      }

      const configuration = await storage.updateConfiguration(id, validatedData);
      
      // Restart scheduler if active configuration was updated
      if (configuration.isActive) {
        await schedulerService.stopScheduler();
        await schedulerService.startScheduler();
      }

      res.json(configuration);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Test connection routes
  app.post("/api/test-connection/testrail", async (req, res) => {
    try {
      const { url, username, apiKey, projectId } = req.body;
      
      if (!url || !username || !apiKey) {
        return res.status(400).json({ message: "Missing required TestRail credentials" });
      }

      await testRailService.initialize({ url, username, apiKey, projectId });
      res.json({ success: true, message: "TestRail connection successful" });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  });

  app.post("/api/test-connection/jira", async (req, res) => {
    try {
      const { url, username, apiKey, projectKey } = req.body;
      
      if (!url || !username || !apiKey) {
        return res.status(400).json({ message: "Missing required Jira credentials" });
      }

      await jiraService.initialize({ url, username, apiKey, projectKey });
      res.json({ success: true, message: "Jira connection successful" });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  });

  app.post("/api/test-connection/quip", async (req, res) => {
    try {
      const { accessToken, folderId, documentIds } = req.body;
      
      if (!accessToken) {
        return res.status(400).json({ message: "Missing Quip access token" });
      }

      await quipService.initialize({ 
        accessToken, 
        folderId,
        documentIds: documentIds ? documentIds.split(',').map((id: string) => id.trim()) : []
      });
      res.json({ success: true, message: "Quip connection successful" });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  });

  // Report routes
  app.get("/api/reports", async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
      const reports = await storage.getReports(limit);
      res.json(reports);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/reports/generate", async (req, res) => {
    try {
      const config = await storage.getActiveConfiguration();
      if (!config) {
        return res.status(400).json({ message: "No active configuration found" });
      }

      const reportId = await schedulerService.generateAndSendReport(config.id, 'manual');
      res.json({ reportId, message: "Report generation started" });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // System status routes
  app.get("/api/status", async (req, res) => {
    try {
      const apiStatuses = await storage.getAllApiStatuses();
      const nextRun = await schedulerService.getNextScheduledTime();
      
      res.json({
        services: apiStatuses,
        nextScheduledRun: nextRun,
        systemTime: new Date(),
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // System logs routes
  app.get("/api/logs", async (req, res) => {
    try {
      const level = req.query.level as string;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
      
      const logs = level 
        ? await storage.getSystemLogsByLevel(level, limit)
        : await storage.getSystemLogs(limit);
      
      res.json(logs);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/logs", async (req, res) => {
    try {
      await storage.clearSystemLogs();
      res.json({ message: "System logs cleared" });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Test email route
  app.post("/api/test-email", async (req, res) => {
    try {
      const { sender, recipients, clientId, clientSecret, tenantId } = req.body;
      
      if (!sender || !recipients || !clientId || !clientSecret || !tenantId) {
        return res.status(400).json({ message: "Missing required email configuration" });
      }

      // Create test email content
      const testSubject = "Test Email - Report Automation System";
      const testBody = `
        <h2>Test Email Successful! 🎉</h2>
        <p>This is a test email from your automated reporting system.</p>
        <p>If you receive this email, your Outlook integration is working correctly.</p>
        <p><strong>Configuration Details:</strong></p>
        <ul>
          <li>Sender: ${sender}</li>
          <li>Test sent at: ${new Date().toISOString()}</li>
        </ul>
        <p>You can now proceed to set up your automated reports.</p>
      `;

      // Send test email using the email service
      await emailService.sendEmail({
        sender,
        recipients: recipients.split(',').map((email: string) => email.trim()),
        subject: testSubject,
        htmlContent: testBody,
        clientId,
        clientSecret,
        tenantId,
      });

      res.json({ 
        success: true, 
        message: "Test email sent successfully",
        timestamp: new Date()
      });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  });

  // Report template routes
  app.get("/api/report-templates", async (req, res) => {
    try {
      const templates = await storage.getAllReportTemplates();
      res.json(templates);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/report-templates/category/:category", async (req, res) => {
    try {
      const { category } = req.params;
      const templates = await storage.getReportTemplatesByCategory(category);
      res.json(templates);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/report-templates", async (req, res) => {
    try {
      const { name, description, category, htmlTemplate, placeholders } = req.body;
      
      const templateData = {
        name,
        description,
        type: "custom",
        category: category || "custom",
        htmlTemplate,
        placeholders: placeholders || [],
        isActive: true,
        isDefault: false,
        createdBy: "user",
      };

      const template = await storage.createReportTemplate(templateData);
      res.json(template);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.put("/api/report-templates/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const template = await storage.updateReportTemplate(id, updates);
      res.json(template);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/report-templates/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteReportTemplate(id);
      res.json({ message: "Template deleted successfully" });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Data sync route
  app.post("/api/sync", async (req, res) => {
    try {
      const config = await storage.getActiveConfiguration();
      if (!config) {
        return res.status(400).json({ message: "No active configuration found" });
      }

      // Test all connections
      const results = {
        testrail: false,
        jira: false,
        quip: false,
      };

      if (config.testrailUrl && config.testrailApiKey) {
        try {
          await testRailService.initialize({
            url: config.testrailUrl,
            username: config.testrailUsername || '',
            apiKey: config.testrailApiKey,
            projectId: config.testrailProjectId || '',
          });
          results.testrail = true;
        } catch (error) {
          // Error already logged in service
        }
      }

      if (config.jiraUrl && config.jiraApiKey) {
        try {
          await jiraService.initialize({
            url: config.jiraUrl,
            username: config.jiraUsername || '',
            apiKey: config.jiraApiKey,
            projectKey: config.jiraProjectKey || '',
            jqlQuery: config.jiraJqlQuery || '',
          });
          results.jira = true;
        } catch (error) {
          // Error already logged in service
        }
      }

      if (config.quipAccessToken) {
        try {
          await quipService.initialize({
            accessToken: config.quipAccessToken,
            folderId: config.quipFolderId || undefined,
            documentIds: config.quipDocumentIds?.split(',').map(id => id.trim()) || [],
          });
          results.quip = true;
        } catch (error) {
          // Error already logged in service
        }
      }

      res.json({ 
        message: "Data sync completed", 
        results,
        timestamp: new Date()
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
