import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sidebar } from "@/components/layout/sidebar";
import { CheckCircle, AlertTriangle, Clock, FileText, Eye, Download, Plus, Upload, Edit, Trash, Palette } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ReportTemplate {
  id: string;
  name: string;
  description?: string;
  type: 'default' | 'custom' | 'imported';
  category: 'executive' | 'technical' | 'sprint' | 'custom';
  htmlTemplate: string;
  placeholders: string[];
  isActive: boolean;
  isDefault: boolean;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

interface Report {
  id: string;
  configurationId?: string;
  status: 'success' | 'failed' | 'pending';
  type: 'manual' | 'scheduled';
  data: any;
  emailStatus?: 'sent' | 'failed' | 'pending';
  errorMessage?: string;
  recipientCount?: number;
  executionTimeMs?: number;
  createdAt: string;
}

export default function Reports() {
  const [selectedTemplate, setSelectedTemplate] = useState<ReportTemplate | null>(null);
  const [templateDialogOpen, setTemplateDialogOpen] = useState(false);
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [newTemplate, setNewTemplate] = useState({
    name: "",
    description: "",
    category: "custom",
    htmlTemplate: "",
    placeholders: [] as string[]
  });
  const [importedEmail, setImportedEmail] = useState("");
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: reports, isLoading: reportsLoading } = useQuery({
    queryKey: ["/api/reports"],
    refetchInterval: 30000,
  });

  const { data: templates, isLoading: templatesLoading } = useQuery({
    queryKey: ["/api/report-templates"],
    refetchInterval: 60000,
  });

  const createTemplateMutation = useMutation({
    mutationFn: async (templateData: any) => {
      const response = await fetch("/api/report-templates", {
        method: "POST",
        body: JSON.stringify(templateData),
        headers: { "Content-Type": "application/json" }
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/report-templates"] });
      toast({ title: "Success", description: "Report template created successfully" });
      setTemplateDialogOpen(false);
      setNewTemplate({ name: "", description: "", category: "custom", htmlTemplate: "", placeholders: [] });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to create template", variant: "destructive" });
    }
  });

  const deleteTemplateMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/report-templates/${id}`, { method: "DELETE" });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/report-templates"] });
      toast({ title: "Success", description: "Template deleted successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to delete template", variant: "destructive" });
    }
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'failed':
        return <AlertTriangle className="w-4 h-4 text-red-600" />;
      case 'pending':
        return <Clock className="w-4 h-4 text-yellow-600" />;
      default:
        return <Clock className="w-4 h-4 text-gray-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'success':
        return <Badge className="bg-green-100 text-green-800">Success</Badge>;
      case 'failed':
        return <Badge variant="destructive">Failed</Badge>;
      case 'pending':
        return <Badge variant="secondary">Pending</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const getCategoryBadge = (category: string, isDefault: boolean) => {
    const colorMap: Record<string, string> = {
      executive: "bg-blue-100 text-blue-800",
      technical: "bg-purple-100 text-purple-800",
      sprint: "bg-green-100 text-green-800",
      custom: "bg-gray-100 text-gray-800",
    };

    return (
      <div className="flex gap-2">
        <Badge className={colorMap[category] || colorMap.custom}>
          {category.charAt(0).toUpperCase() + category.slice(1)}
        </Badge>
        {isDefault && <Badge variant="outline">Default</Badge>}
      </div>
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const formatDuration = (ms: number | null) => {
    if (!ms) return 'N/A';
    
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}m`;
  };

  const extractPlaceholders = (htmlTemplate: string) => {
    const matches = htmlTemplate.match(/\{\{([^}]+)\}\}/g);
    return matches ? matches.map(match => match.replace(/[{}]/g, '')) : [];
  };

  const handleCreateTemplate = () => {
    if (!newTemplate.name || !newTemplate.htmlTemplate) {
      toast({ title: "Error", description: "Name and HTML template are required", variant: "destructive" });
      return;
    }

    const placeholders = extractPlaceholders(newTemplate.htmlTemplate);
    
    createTemplateMutation.mutate({
      ...newTemplate,
      placeholders
    });
  };

  const handleDeleteTemplate = (template: ReportTemplate) => {
    if (template.isDefault) {
      toast({ title: "Error", description: "Cannot delete default templates", variant: "destructive" });
      return;
    }

    if (confirm(`Are you sure you want to delete "${template.name}"?`)) {
      deleteTemplateMutation.mutate(template.id);
    }
  };

  const previewTemplate = (template: ReportTemplate) => {
    setSelectedTemplate(template);
    setPreviewDialogOpen(true);
  };

  const parseOutlookEmail = (emailContent: string) => {
    // Basic email parsing to extract subject and body
    const lines = emailContent.split('\n');
    let subject = '';
    let body = '';
    let isBody = false;
    
    for (const line of lines) {
      if (line.toLowerCase().startsWith('subject:')) {
        subject = line.substring(8).trim();
      } else if (isBody || (!line.includes(':') && line.trim() !== '')) {
        isBody = true;
        body += line + '\n';
      }
    }
    
    // Convert plain text to basic HTML
    const htmlBody = body
      .split('\n')
      .map(line => line.trim() ? `<p>${line}</p>` : '<br>')
      .join('\n');
    
    return {
      subject: subject || 'Imported Email Template',
      htmlTemplate: `
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: 'Segoe UI', sans-serif; line-height: 1.6; color: #333; }
        .email-container { max-width: 600px; margin: 0 auto; padding: 20px; }
        h1 { color: #2563eb; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px; }
        p { margin-bottom: 16px; }
        .highlight { background-color: #fef3c7; padding: 2px 4px; border-radius: 3px; }
    </style>
</head>
<body>
    <div class="email-container">
        <h1>${subject}</h1>
        ${htmlBody}
        <hr>
        <p><em>Report generated on {{reportDate}}</em></p>
    </div>
</body>
</html>
      `.trim()
    };
  };

  const handleImportEmail = () => {
    if (!importedEmail.trim()) {
      toast({ title: "Error", description: "Please paste an email content to import", variant: "destructive" });
      return;
    }

    const parsed = parseOutlookEmail(importedEmail);
    const placeholders = extractPlaceholders(parsed.htmlTemplate);
    
    setNewTemplate({
      name: parsed.subject,
      description: "Imported from Outlook email",
      category: "custom",
      htmlTemplate: parsed.htmlTemplate,
      placeholders
    });
    
    setImportDialogOpen(false);
    setTemplateDialogOpen(true);
    setImportedEmail("");
    
    toast({ title: "Success", description: "Email template imported successfully" });
  };

  return (
    <div className="flex h-screen">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-foreground">Report Management</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Manage templates and view generated reports
              </p>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6">
          <Tabs defaultValue="templates" className="space-y-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="templates" data-testid="tab-templates">Report Templates</TabsTrigger>
              <TabsTrigger value="history" data-testid="tab-history">Report History</TabsTrigger>
            </TabsList>

            {/* Templates Tab */}
            <TabsContent value="templates" className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium">Available Templates</h3>
                <div className="flex gap-2">
                  <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" data-testid="button-import-email">
                        <Upload className="w-4 h-4 mr-2" />
                        Import Email
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                      <DialogHeader>
                        <DialogTitle>Import Outlook Email Template</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="email-content">Email Content</Label>
                          <Textarea
                            id="email-content"
                            value={importedEmail}
                            onChange={(e) => setImportedEmail(e.target.value)}
                            placeholder="Paste your Outlook email content here...\n\nSubject: Weekly QA Report\nFrom: qa-team@company.com\nTo: stakeholders@company.com\n\nDear Team,\n\nHere's this week's quality assurance summary...\n"
                            className="min-h-[300px] font-mono text-sm"
                            data-testid="textarea-email-import"
                          />
                          <p className="text-sm text-muted-foreground mt-2">
                            Paste the complete email including headers (Subject, From, To) and body content. 
                            The system will convert it to an HTML template with placeholder variables.
                          </p>
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" onClick={() => setImportDialogOpen(false)} data-testid="button-cancel-import">
                            Cancel
                          </Button>
                          <Button onClick={handleImportEmail} data-testid="button-process-import">
                            Import & Convert
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                  
                  <Dialog open={templateDialogOpen} onOpenChange={setTemplateDialogOpen}>
                    <DialogTrigger asChild>
                      <Button data-testid="button-create-template">
                        <Plus className="w-4 h-4 mr-2" />
                        Create Template
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>Create Report Template</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="template-name">Template Name</Label>
                          <Input
                            id="template-name"
                            value={newTemplate.name}
                            onChange={(e) => setNewTemplate(prev => ({ ...prev, name: e.target.value }))}
                            placeholder="e.g., Weekly QA Summary"
                            data-testid="input-template-name"
                          />
                        </div>
                        
                        <div>
                          <Label htmlFor="template-description">Description</Label>
                          <Input
                            id="template-description"
                            value={newTemplate.description}
                            onChange={(e) => setNewTemplate(prev => ({ ...prev, description: e.target.value }))}
                            placeholder="Brief description of this template"
                            data-testid="input-template-description"
                          />
                        </div>

                        <div>
                          <Label htmlFor="template-category">Category</Label>
                          <Select value={newTemplate.category} onValueChange={(value) => setNewTemplate(prev => ({ ...prev, category: value }))}>
                            <SelectTrigger data-testid="select-template-category">
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="executive">Executive</SelectItem>
                              <SelectItem value="technical">Technical</SelectItem>
                              <SelectItem value="sprint">Sprint</SelectItem>
                              <SelectItem value="custom">Custom</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label htmlFor="template-html">HTML Template</Label>
                          <Textarea
                            id="template-html"
                            value={newTemplate.htmlTemplate}
                            onChange={(e) => setNewTemplate(prev => ({ ...prev, htmlTemplate: e.target.value }))}
                            placeholder="HTML template with placeholders like {{reportDate}}, {{testPassRate}}, etc."
                            className="min-h-[200px] font-mono text-sm"
                            data-testid="textarea-template-html"
                          />
                          <p className="text-sm text-muted-foreground mt-1">
                            Use double braces for placeholders: <code>{'{{variable}}'}</code>
                          </p>
                        </div>

                        <div className="flex justify-end gap-2">
                          <Button variant="outline" onClick={() => {
                            setTemplateDialogOpen(false);
                            setNewTemplate({ name: "", description: "", category: "custom", htmlTemplate: "", placeholders: [] });
                          }} data-testid="button-cancel-template">
                            Cancel
                          </Button>
                          <Button 
                            onClick={handleCreateTemplate} 
                            disabled={createTemplateMutation.isPending}
                            data-testid="button-save-template"
                          >
                            {createTemplateMutation.isPending ? "Creating..." : "Create Template"}
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>

              {templatesLoading ? (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3].map(i => (
                    <Card key={i} className="animate-pulse">
                      <CardContent className="p-4">
                        <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                        <div className="h-3 bg-muted rounded w-full mb-4"></div>
                        <div className="flex justify-between items-center">
                          <div className="h-5 bg-muted rounded w-16"></div>
                          <div className="h-8 bg-muted rounded w-20"></div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {(templates as ReportTemplate[])?.map((template: ReportTemplate) => (
                    <Card key={template.id} className="hover:shadow-md transition-shadow" data-testid={`template-card-${template.id}`}>
                      <CardHeader className="pb-3">
                        <div className="flex justify-between items-start">
                          <div className="space-y-1 flex-1">
                            <CardTitle className="text-lg">{template.name}</CardTitle>
                            {template.description && (
                              <p className="text-sm text-muted-foreground">{template.description}</p>
                            )}
                          </div>
                          <div className="flex gap-1 ml-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => previewTemplate(template)}
                              data-testid={`button-preview-${template.id}`}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            {!template.isDefault && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDeleteTemplate(template)}
                                data-testid={`button-delete-${template.id}`}
                              >
                                <Trash className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="flex justify-between items-center">
                          {getCategoryBadge(template.category, template.isDefault)}
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Palette className="w-3 h-3" />
                            {template.placeholders.length} variables
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground mt-2">
                          Created {formatDate(template.createdAt)}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* History Tab */}
            <TabsContent value="history" className="space-y-4">
              <h3 className="text-lg font-medium">Recent Reports</h3>

              {reportsLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map(i => (
                    <Card key={i} className="animate-pulse">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-center">
                          <div className="space-y-2 flex-1">
                            <div className="h-4 bg-muted rounded w-1/4"></div>
                            <div className="h-3 bg-muted rounded w-1/2"></div>
                          </div>
                          <div className="h-6 bg-muted rounded w-16"></div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : !reports || (reports as Report[]).length === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center">
                    <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-medium mb-2">No reports generated yet</h3>
                    <p className="text-muted-foreground">
                      Configure your data sources and run your first report to see results here.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {(reports as Report[])?.map((report: Report) => (
                    <Card key={report.id} className="hover:shadow-sm transition-shadow" data-testid={`report-${report.id}`}>
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start">
                          <div className="space-y-2 flex-1">
                            <div className="flex items-center gap-3">
                              {getStatusIcon(report.status)}
                              <div>
                                <h4 className="font-medium">
                                  {report.type === 'manual' ? 'Manual Report' : 'Scheduled Report'}
                                </h4>
                                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                  <span>{formatDate(report.createdAt)}</span>
                                  {report.executionTimeMs && (
                                    <span>Duration: {formatDuration(report.executionTimeMs)}</span>
                                  )}
                                  {report.recipientCount && (
                                    <span>Recipients: {report.recipientCount}</span>
                                  )}
                                </div>
                              </div>
                            </div>
                            {report.errorMessage && (
                              <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                                {report.errorMessage}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 ml-4">
                            {getStatusBadge(report.status)}
                            {report.emailStatus && (
                              <Badge variant={report.emailStatus === 'sent' ? 'default' : 'secondary'}>
                                Email {report.emailStatus}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Template Preview Dialog */}
      <Dialog open={previewDialogOpen} onOpenChange={setPreviewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Template Preview: {selectedTemplate?.name}</DialogTitle>
          </DialogHeader>
          {selectedTemplate && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium mb-2">Template Details</h4>
                  <div className="space-y-2 text-sm">
                    <div><strong>Category:</strong> {selectedTemplate.category}</div>
                    <div><strong>Type:</strong> {selectedTemplate.type}</div>
                    <div><strong>Created:</strong> {formatDate(selectedTemplate.createdAt)}</div>
                    <div><strong>Variables:</strong> {selectedTemplate.placeholders.length}</div>
                  </div>
                </div>
                <div>
                  <h4 className="font-medium mb-2">Available Variables</h4>
                  <div className="text-sm space-y-1 max-h-32 overflow-y-auto">
                    {selectedTemplate.placeholders.map((placeholder, index) => (
                      <code key={index} className="block bg-muted px-2 py-1 rounded text-xs">
                        {`{{${placeholder}}}`}
                      </code>
                    ))}
                  </div>
                </div>
              </div>
              
              <div>
                <h4 className="font-medium mb-2">HTML Template</h4>
                <div className="border rounded-lg p-4 bg-muted max-h-96 overflow-y-auto">
                  <pre className="text-sm whitespace-pre-wrap">{selectedTemplate.htmlTemplate}</pre>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}