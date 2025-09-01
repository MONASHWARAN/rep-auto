import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormDescription } from "@/components/ui/form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { insertConfigurationSchema } from "@shared/schema";
import { z } from "zod";
import { CheckCircle, AlertCircle, ChevronDown, ChevronRight, Info, ExternalLink, Key, Plus, Minus, Mail, FileText, Wifi } from "lucide-react";

// Extended schema for multiple Jira projects
const configFormSchema = insertConfigurationSchema.extend({
  emailRecipients: z.string().min(1, "At least one recipient is required"),
  jiraProjects: z.array(z.object({
    key: z.string().min(1, "Project key is required"),
    name: z.string().optional(),
    jqlQuery: z.string().optional(),
  })).default([{ key: "", name: "", jqlQuery: "" }]),
});

type ConfigFormData = z.infer<typeof configFormSchema>;

interface HelpSectionProps {
  title: string;
  children: React.ReactNode;
}

function HelpSection({ title, children }: HelpSectionProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <Button variant="ghost" size="sm" className="flex items-center gap-2 p-0 h-auto text-blue-600 hover:text-blue-800">
          {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          <Info className="w-4 h-4" />
          How to get {title}
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-2">
        <Alert>
          <AlertDescription className="text-sm">
            {children}
          </AlertDescription>
        </Alert>
      </CollapsibleContent>
    </Collapsible>
  );
}

export function ConfigurationPanel() {
  const { toast } = useToast();
  const [testingConnection, setTestingConnection] = useState<string | null>(null);
  const [jiraProjects, setJiraProjects] = useState<Array<{ key: string; name?: string; jqlQuery?: string }>>([{ key: "", name: "", jqlQuery: "" }]);

  const { data: activeConfig, isLoading } = useQuery<any>({
    queryKey: ["/api/configurations/active"],
  });

  const { data: status } = useQuery<any>({
    queryKey: ["/api/status"],
    refetchInterval: 10000,
  });

  const form = useForm<ConfigFormData>({
    resolver: zodResolver(configFormSchema),
    defaultValues: {
      name: activeConfig?.name || "Default Configuration",
      testrailUrl: activeConfig?.testrailUrl || "",
      testrailUsername: activeConfig?.testrailUsername || "",
      testrailApiKey: activeConfig?.testrailApiKey || "",
      testrailProjectId: activeConfig?.testrailProjectId || "",
      jiraUrl: activeConfig?.jiraUrl || "",
      jiraUsername: activeConfig?.jiraUsername || "",
      jiraApiKey: activeConfig?.jiraApiKey || "",
      jiraProjectKey: activeConfig?.jiraProjectKey || "",
      jiraJqlQuery: activeConfig?.jiraJqlQuery || "",
      jiraProjects: jiraProjects,
      quipAccessToken: activeConfig?.quipAccessToken || "",
      quipFolderId: activeConfig?.quipFolderId || "",
      quipDocumentIds: activeConfig?.quipDocumentIds || "",
      emailSender: activeConfig?.emailSender || "",
      emailRecipients: activeConfig?.emailRecipients || "",
      microsoftClientId: activeConfig?.microsoftClientId || "",
      microsoftClientSecret: activeConfig?.microsoftClientSecret || "",
      microsoftTenantId: activeConfig?.microsoftTenantId || "",
      scheduleFrequency: activeConfig?.scheduleFrequency || "daily",
      scheduleTime: activeConfig?.scheduleTime || "08:00",
      includeCharts: activeConfig?.includeCharts ?? true,
      businessDaysOnly: activeConfig?.businessDaysOnly ?? true,
      maxRetryAttempts: activeConfig?.maxRetryAttempts || 3,
      retryDelaySeconds: activeConfig?.retryDelaySeconds || 30,
      notifyOnFailure: activeConfig?.notifyOnFailure ?? true,
      dateRangeDays: activeConfig?.dateRangeDays || 7,
      isActive: activeConfig?.isActive ?? true,
    },
  });

  const saveConfigMutation = useMutation({
    mutationFn: async (data: ConfigFormData) => {
      // Convert jiraProjects array to comma-separated strings for existing schema
      const configData = {
        ...data,
        jiraProjectKey: data.jiraProjects.map(p => p.key).filter(k => k).join(','),
        jiraJqlQuery: data.jiraProjects.map(p => p.jqlQuery || `project = ${p.key}`).filter(q => q).join(' OR '),
      };
      
      if (activeConfig?.id) {
        return apiRequest("PUT", `/api/configurations/${activeConfig.id}`, configData);
      } else {
        return apiRequest("POST", "/api/configurations", configData);
      }
    },
    onSuccess: () => {
      toast({
        title: "Configuration saved",
        description: "Your settings have been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/configurations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/status"] });
    },
    onError: (error: any) => {
      toast({
        title: "Save failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const testConnectionMutation = useMutation({
    mutationFn: async ({ service, data }: { service: string; data: any }) => {
      return apiRequest("POST", `/api/test-connection/${service}`, data);
    },
    onSuccess: (_, { service }) => {
      toast({
        title: "Connection successful",
        description: `${service.toUpperCase()} API connection verified.`,
      });
      setTestingConnection(null);
      queryClient.invalidateQueries({ queryKey: ["/api/status"] });
    },
    onError: (error: any, { service }) => {
      toast({
        title: "Connection failed",
        description: `${service.toUpperCase()}: ${error.message}`,
        variant: "destructive",
      });
      setTestingConnection(null);
    },
  });

  const testEmailMutation = useMutation({
    mutationFn: async () => {
      const formData = form.getValues();
      return apiRequest("POST", "/api/test-email", {
        sender: formData.emailSender,
        recipients: formData.emailRecipients,
        clientId: formData.microsoftClientId,
        clientSecret: formData.microsoftClientSecret,
        tenantId: formData.microsoftTenantId,
      });
    },
    onSuccess: () => {
      toast({
        title: "Test email sent",
        description: "Check your inbox to verify the email integration is working.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Email test failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const testConnection = async (service: string) => {
    setTestingConnection(service);
    const formData = form.getValues();

    let testData: any = {};
    
    switch (service) {
      case 'testrail':
        testData = {
          url: formData.testrailUrl,
          username: formData.testrailUsername,
          apiKey: formData.testrailApiKey,
          projectId: formData.testrailProjectId,
        };
        break;
      case 'jira':
        testData = {
          url: formData.jiraUrl,
          username: formData.jiraUsername,
          apiKey: formData.jiraApiKey,
          projectKey: formData.jiraProjects[0]?.key || formData.jiraProjectKey,
        };
        break;
      case 'quip':
        testData = {
          accessToken: formData.quipAccessToken,
          folderId: formData.quipFolderId,
          documentIds: formData.quipDocumentIds,
        };
        break;
    }

    testConnectionMutation.mutate({ service, data: testData });
  };

  const addJiraProject = () => {
    const current = form.getValues('jiraProjects') || [];
    const updated = [...current, { key: "", name: "", jqlQuery: "" }];
    form.setValue('jiraProjects', updated);
    setJiraProjects(updated);
  };

  const removeJiraProject = (index: number) => {
    const current = form.getValues('jiraProjects') || [];
    const updated = current.filter((_, i) => i !== index);
    form.setValue('jiraProjects', updated);
    setJiraProjects(updated);
  };

  const updateJiraProject = (index: number, field: string, value: string) => {
    const current = form.getValues('jiraProjects') || [];
    const updated = [...current];
    updated[index] = { ...updated[index], [field]: value };
    form.setValue('jiraProjects', updated);
    setJiraProjects(updated);
  };

  const getServiceStatus = (serviceName: string) => {
    if (!status?.services) return { status: 'disconnected', lastSuccessfulCall: null };
    const service = status.services.find((s: any) => s.service === serviceName);
    return service || { status: 'disconnected', lastSuccessfulCall: null };
  };

  const getConnectionStatusIcon = (serviceName: string) => {
    const serviceStatus = getServiceStatus(serviceName);
    if (serviceStatus.status === 'connected') {
      return <CheckCircle className="w-5 h-5 text-green-600" />;
    } else if (serviceStatus.status === 'error') {
      return <AlertCircle className="w-5 h-5 text-red-600" />;
    } else {
      return <Wifi className="w-5 h-5 text-gray-400" />;
    }
  };

  const onSubmit = (data: ConfigFormData) => {
    saveConfigMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div>Loading configuration...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* TestRail Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
                    <CheckCircle className="w-5 h-5 text-blue-600" />
                  </div>
                  TestRail Integration
                </div>
                <div className="flex items-center space-x-2">
                  {getConnectionStatusIcon('testrail')}
                  <span className="text-sm text-muted-foreground">
                    {getServiceStatus('testrail').status === 'connected' ? 'Connected' : 'Not Connected'}
                  </span>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <HelpSection title="TestRail credentials">
                <div className="space-y-2">
                  <p><strong>1. Server URL:</strong> Your TestRail instance URL (e.g., https://company.testrail.com)</p>
                  <p><strong>2. Username:</strong> Your TestRail login email</p>
                  <p><strong>3. API Key:</strong> Go to TestRail → User Profile → Settings → API Keys → Generate new key</p>
                  <p><strong>4. Project ID:</strong> Found in TestRail project URL or project settings</p>
                  <p className="text-blue-600">
                    <ExternalLink className="w-4 h-4 inline mr-1" />
                    <a href="https://help.testrail.com/getting-started/testrail-api" target="_blank" rel="noopener noreferrer">
                      TestRail API Documentation
                    </a>
                  </p>
                </div>
              </HelpSection>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="testrailUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>TestRail Server URL</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="https://your-company.testrail.com" 
                          {...field} 
                          data-testid="input-testrail-url"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="testrailProjectId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Project ID</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="1" 
                          {...field} 
                          data-testid="input-testrail-project-id"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="testrailUsername"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username/Email</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="user@company.com" 
                          {...field} 
                          data-testid="input-testrail-username"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="testrailApiKey"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>API Key</FormLabel>
                      <FormControl>
                        <Input 
                          type="password" 
                          placeholder="Enter your TestRail API key" 
                          {...field} 
                          data-testid="input-testrail-api-key"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => testConnection('testrail')}
                disabled={testingConnection === 'testrail'}
                data-testid="button-test-testrail"
              >
                {testingConnection === 'testrail' ? 'Testing Connection...' : 'Test TestRail Connection'}
              </Button>
            </CardContent>
          </Card>

          {/* Jira Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center mr-3">
                    <Plus className="w-5 h-5 text-indigo-600" />
                  </div>
                  Jira Integration (Multiple Projects)
                </div>
                <div className="flex items-center space-x-2">
                  {getConnectionStatusIcon('jira')}
                  <span className="text-sm text-muted-foreground">
                    {getServiceStatus('jira').status === 'connected' ? 'Connected' : 'Not Connected'}
                  </span>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <HelpSection title="Jira credentials">
                <div className="space-y-2">
                  <p><strong>1. Jira URL:</strong> Your Atlassian instance URL (e.g., https://company.atlassian.net)</p>
                  <p><strong>2. Username:</strong> Your Atlassian account email</p>
                  <p><strong>3. API Token:</strong> Go to Atlassian Account → Security → API tokens → Create API token</p>
                  <p><strong>4. Project Keys:</strong> Found in Jira project settings or URL (e.g., PROJ, DEV, TEST)</p>
                  <p className="text-blue-600">
                    <ExternalLink className="w-4 h-4 inline mr-1" />
                    <a href="https://id.atlassian.com/manage-profile/security/api-tokens" target="_blank" rel="noopener noreferrer">
                      Create Atlassian API Token
                    </a>
                  </p>
                </div>
              </HelpSection>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="jiraUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Jira Instance URL</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="https://company.atlassian.net" 
                          {...field} 
                          data-testid="input-jira-url"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="jiraUsername"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username/Email</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="user@company.com" 
                          {...field} 
                          data-testid="input-jira-username"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="jiraApiKey"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>API Token</FormLabel>
                    <FormControl>
                      <Input 
                        type="password" 
                        placeholder="Enter your Jira API token" 
                        {...field} 
                        data-testid="input-jira-api-key"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              {/* Multiple Jira Projects */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <FormLabel>Jira Projects</FormLabel>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm" 
                    onClick={addJiraProject}
                    data-testid="button-add-jira-project"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Project
                  </Button>
                </div>
                
                {jiraProjects.map((project, index) => (
                  <Card key={index} className="p-4 bg-gray-50">
                    <div className="flex items-start justify-between mb-3">
                      <h4 className="text-sm font-medium">Project {index + 1}</h4>
                      {jiraProjects.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeJiraProject(index)}
                          data-testid={`button-remove-jira-project-${index}`}
                        >
                          <Minus className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <FormLabel className="text-xs">Project Key</FormLabel>
                        <Input
                          placeholder="PROJ"
                          value={project.key || ""}
                          onChange={(e) => updateJiraProject(index, 'key', e.target.value)}
                          data-testid={`input-jira-project-key-${index}`}
                        />
                      </div>
                      <div>
                        <FormLabel className="text-xs">Project Name (Optional)</FormLabel>
                        <Input
                          placeholder="Project Name"
                          value={project.name || ""}
                          onChange={(e) => updateJiraProject(index, 'name', e.target.value)}
                          data-testid={`input-jira-project-name-${index}`}
                        />
                      </div>
                      <div>
                        <FormLabel className="text-xs">Custom JQL (Optional)</FormLabel>
                        <Input
                          placeholder="status != Closed"
                          value={project.jqlQuery || ""}
                          onChange={(e) => updateJiraProject(index, 'jqlQuery', e.target.value)}
                          data-testid={`input-jira-project-jql-${index}`}
                        />
                      </div>
                    </div>
                  </Card>
                ))}
              </div>

              <Button 
                type="button" 
                variant="outline" 
                onClick={() => testConnection('jira')}
                disabled={testingConnection === 'jira'}
                data-testid="button-test-jira"
              >
                {testingConnection === 'jira' ? 'Testing Connection...' : 'Test Jira Connection'}
              </Button>
            </CardContent>
          </Card>

          {/* Quip Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center mr-3">
                    <FileText className="w-5 h-5 text-emerald-600" />
                  </div>
                  Quip Integration
                </div>
                <div className="flex items-center space-x-2">
                  {getConnectionStatusIcon('quip')}
                  <span className="text-sm text-muted-foreground">
                    {getServiceStatus('quip').status === 'connected' ? 'Connected' : 'Not Connected'}
                  </span>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <HelpSection title="Quip credentials">
                <div className="space-y-2">
                  <p><strong>1. Access Token:</strong> Go to Quip → Account Settings → Developer → Personal Access Token</p>
                  <p><strong>2. Folder ID:</strong> Found in Quip folder URL after /folder/ (optional)</p>
                  <p><strong>3. Document IDs:</strong> Found in Quip document URLs, comma-separated for multiple docs</p>
                  <p className="text-blue-600">
                    <ExternalLink className="w-4 h-4 inline mr-1" />
                    <a href="https://quip.com/dev/token" target="_blank" rel="noopener noreferrer">
                      Generate Quip Access Token
                    </a>
                  </p>
                </div>
              </HelpSection>

              <FormField
                control={form.control}
                name="quipAccessToken"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quip Access Token</FormLabel>
                    <FormControl>
                      <Input 
                        type="password" 
                        placeholder="Enter your Quip access token" 
                        {...field} 
                        data-testid="input-quip-token"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="quipFolderId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Folder ID (Optional)</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Quip folder ID" 
                          {...field} 
                          data-testid="input-quip-folder-id"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="quipDocumentIds"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Document IDs</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="doc1,doc2,doc3" 
                          {...field} 
                          data-testid="input-quip-document-ids"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => testConnection('quip')}
                disabled={testingConnection === 'quip'}
                data-testid="button-test-quip"
              >
                {testingConnection === 'quip' ? 'Testing Connection...' : 'Test Quip Connection'}
              </Button>
            </CardContent>
          </Card>

          {/* Outlook Email Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center mr-3">
                    <Mail className="w-5 h-5 text-orange-600" />
                  </div>
                  Outlook Email Integration
                </div>
                <div className="flex items-center space-x-2">
                  {getConnectionStatusIcon('email')}
                  <span className="text-sm text-muted-foreground">
                    {getServiceStatus('email').status === 'connected' ? 'Connected' : 'Not Connected'}
                  </span>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <HelpSection title="Microsoft Graph API credentials">
                <div className="space-y-2">
                  <p><strong>Step-by-step setup:</strong></p>
                  <ol className="list-decimal list-inside space-y-1 ml-4">
                    <li>Go to Azure Portal → App registrations → New registration</li>
                    <li>Name your app (e.g., "Report Automation") and register</li>
                    <li>Copy the <strong>Application (client) ID</strong></li>
                    <li>Copy the <strong>Directory (tenant) ID</strong></li>
                    <li>Go to Certificates & secrets → New client secret → Copy the value</li>
                    <li>Go to API permissions → Add permission → Microsoft Graph → Application permissions</li>
                    <li>Add <strong>Mail.Send</strong> permission and grant admin consent</li>
                  </ol>
                  <p className="text-blue-600 mt-2">
                    <ExternalLink className="w-4 h-4 inline mr-1" />
                    <a href="https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade" target="_blank" rel="noopener noreferrer">
                      Azure App Registrations
                    </a>
                  </p>
                </div>
              </HelpSection>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="emailSender"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Sender Email</FormLabel>
                      <FormControl>
                        <Input 
                          type="email" 
                          placeholder="reports@company.com" 
                          {...field} 
                          data-testid="input-email-sender"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="microsoftTenantId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Microsoft Tenant ID</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" 
                          {...field} 
                          data-testid="input-microsoft-tenant-id"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="microsoftClientId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Microsoft Client ID</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Application (client) ID" 
                          {...field} 
                          data-testid="input-microsoft-client-id"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="microsoftClientSecret"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Microsoft Client Secret</FormLabel>
                      <FormControl>
                        <Input 
                          type="password" 
                          placeholder="Client secret value" 
                          {...field} 
                          data-testid="input-microsoft-client-secret"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="emailRecipients"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email Recipients</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="qa-team@company.com, manager@company.com, stakeholder@company.com" 
                        {...field} 
                        data-testid="textarea-email-recipients"
                      />
                    </FormControl>
                    <FormDescription>
                      Enter email addresses separated by commas
                    </FormDescription>
                  </FormItem>
                )}
              />
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => testEmailMutation.mutate()}
                disabled={testEmailMutation.isPending}
                data-testid="button-test-email"
              >
                {testEmailMutation.isPending ? 'Sending Test Email...' : 'Send Test Email'}
              </Button>
            </CardContent>
          </Card>

          {/* Automation Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Automation Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="scheduleFrequency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Report Frequency</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-schedule-frequency">
                            <SelectValue placeholder="Select frequency" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="daily">Daily</SelectItem>
                          <SelectItem value="weekly">Weekly</SelectItem>
                          <SelectItem value="monthly">Monthly</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="scheduleTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Send Time</FormLabel>
                      <FormControl>
                        <Input 
                          type="time" 
                          {...field} 
                          data-testid="input-schedule-time"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="dateRangeDays"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Data Range (Days)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          min="1" 
                          max="365" 
                          {...field} 
                          data-testid="input-date-range"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="businessDaysOnly"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <FormLabel>Business Days Only</FormLabel>
                        <FormDescription>
                          Skip weekends when sending reports
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-business-days-only"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="includeCharts"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <FormLabel>Include Charts</FormLabel>
                        <FormDescription>
                          Add visual charts to email reports
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-include-charts"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Save Button */}
          <div className="flex justify-end">
            <Button 
              type="submit" 
              disabled={saveConfigMutation.isPending}
              data-testid="button-save-configuration"
            >
              <Key className="w-4 h-4 mr-2" />
              {saveConfigMutation.isPending ? 'Saving...' : 'Save Configuration'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}