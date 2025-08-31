import axios from 'axios';
import { storage } from '../storage';

interface QuipConfig {
  accessToken: string;
  folderId?: string;
  documentIds: string[];
}

interface QuipDocument {
  id: string;
  title: string;
  created_usec: number;
  updated_usec: number;
  author_id: string;
}

interface QuipSummary {
  documentsAccessed: number;
  lastUpdated: Date;
  documents: Array<{
    id: string;
    title: string;
    lastModified: Date;
  }>;
}

export class QuipService {
  private config: QuipConfig | null = null;
  private baseUrl = 'https://platform.quip.com/1';

  async initialize(config: QuipConfig) {
    this.config = config;
    await this.testConnection();
  }

  async testConnection(): Promise<boolean> {
    if (!this.config) {
      throw new Error('Quip not configured');
    }

    try {
      const startTime = Date.now();
      const response = await axios.get(`${this.baseUrl}/users/current`, {
        headers: {
          'Authorization': `Bearer ${this.config.accessToken}`,
        },
        timeout: 10000,
      });

      const responseTime = Date.now() - startTime;
      
      await storage.updateApiStatus('quip', {
        status: 'connected',
        lastSuccessfulCall: new Date(),
        lastErrorMessage: null,
        responseTimeMs: responseTime,
      });

      await storage.createSystemLog({
        level: 'info',
        source: 'quip',
        message: `Successfully connected to Quip API (${responseTime}ms)`,
        metadata: { user: response.data.name },
      });

      return true;
    } catch (error: any) {
      await storage.updateApiStatus('quip', {
        status: 'error',
        lastErrorMessage: error.message,
      });

      await storage.createSystemLog({
        level: 'error',
        source: 'quip',
        message: `Failed to connect to Quip API: ${error.message}`,
        metadata: { error: error.toString() },
      });

      throw error;
    }
  }

  async getDocuments(): Promise<QuipSummary> {
    if (!this.config) {
      throw new Error('Quip not configured');
    }

    try {
      const startTime = Date.now();
      const documents: QuipDocument[] = [];

      // Get documents from folder if specified
      if (this.config.folderId) {
        const folderResponse = await axios.get(`${this.baseUrl}/folders/${this.config.folderId}`, {
          headers: {
            'Authorization': `Bearer ${this.config.accessToken}`,
          },
          timeout: 15000,
        });

        const folderData = folderResponse.data;
        if (folderData.children) {
          for (const child of folderData.children) {
            if (child.thread_id) {
              documents.push({
                id: child.thread_id,
                title: child.title || 'Untitled Document',
                created_usec: child.created_usec || Date.now() * 1000,
                updated_usec: child.updated_usec || Date.now() * 1000,
                author_id: child.author_id || '',
              });
            }
          }
        }
      }

      // Get specific documents by ID
      for (const docId of this.config.documentIds) {
        try {
          const docResponse = await axios.get(`${this.baseUrl}/threads/${docId}`, {
            headers: {
              'Authorization': `Bearer ${this.config.accessToken}`,
            },
            timeout: 10000,
          });

          const docData = docResponse.data;
          documents.push({
            id: docData.thread.id,
            title: docData.thread.title,
            created_usec: docData.thread.created_usec,
            updated_usec: docData.thread.updated_usec,
            author_id: docData.thread.author_id,
          });
        } catch (docError: any) {
          await storage.createSystemLog({
            level: 'warning',
            source: 'quip',
            message: `Failed to fetch document ${docId}: ${docError.message}`,
            metadata: { documentId: docId, error: docError.toString() },
          });
        }
      }

      const summary: QuipSummary = {
        documentsAccessed: documents.length,
        lastUpdated: new Date(Math.max(...documents.map(d => d.updated_usec)) / 1000),
        documents: documents.map(doc => ({
          id: doc.id,
          title: doc.title,
          lastModified: new Date(doc.updated_usec / 1000),
        })),
      };

      const responseTime = Date.now() - startTime;
      
      await storage.updateApiStatus('quip', {
        status: 'connected',
        lastSuccessfulCall: new Date(),
        responseTimeMs: responseTime,
      });

      await storage.createSystemLog({
        level: 'info',
        source: 'quip',
        message: `Successfully accessed ${documents.length} documents from Quip`,
        metadata: { summary, responseTimeMs: responseTime },
      });

      return summary;
    } catch (error: any) {
      await storage.updateApiStatus('quip', {
        status: 'error',
        lastErrorMessage: error.message,
      });

      await storage.createSystemLog({
        level: 'error',
        source: 'quip',
        message: `Failed to fetch Quip documents: ${error.message}`,
        metadata: { error: error.toString() },
      });

      throw error;
    }
  }
}

export const quipService = new QuipService();
