import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Sidebar } from "@/components/layout/sidebar";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { insertConfigurationSchema } from "@shared/schema";
import { z } from "zod";
import { CheckCircle, Plus, FileText, Mail, Key, Wifi, AlertCircle } from "lucide-react";

const apiCredentialsSchema = z.object({
  // TestRail
  testrailUrl: z.string().optional(),
  testrailUsername: z.string().optional(),
  testrailApiKey: z.string().optional(),
  testrailProjectId: z.string().optional(),
  
  // Jira
  jiraUrl: z.string().optional(),
  jiraUsername: z.string().optional(),
  jiraApiKey: z.string().optional(),
  jiraProjectKey: z.string().optional(),
  jiraJqlQuery: z.string().optional(),
  
  // Quip
  quipAccessToken: z.string().optional(),
  quipFolderId: z.string().optional(),
  quipDocumentIds: z.string().optional(),
  
  // Email (Outlook)
  emailSender: z.string().optional(),
  emailRecipients: z.string().optional(),
  microsoftClientId: z.string().optional(),
  microsoftClientSecret: z.string().optional(),
  microsoftTenantId: z.string().optional(),
});

type ApiCredentialsData = z.infer<typeof apiCredentialsSchema>;

export default function ApiSettings() {
  const { toast } = useToast();
  const [testingConnection, setTestingConnection] = useState<string | null>(null);

  const { data: activeConfig, isLoading } = useQuery({
    queryKey: ["/api/configurations/active"],
  });

  const { data: status } = useQuery({
    queryKey: ["/api/status"],
    refetchInterval: 10000, // Refresh every 10 seconds
  });

  const form = useForm<ApiCredentialsData>({
    resolver: zodResolver(apiCredentialsSchema),
    defaultValues: {
      testrailUrl: activeConfig?.testrailUrl || "",
      testrailUsername: activeConfig?.testrailUsername || "",
      testrailApiKey: activeConfig?.testrailApiKey || "",
      testrailProjectId: activeConfig?.testrailProjectId || "",
      jiraUrl: activeConfig?.jiraUrl || "",
      jiraUsername: activeConfig?.jiraUsername || "",
      jiraApiKey: activeConfig?.jiraApiKey || "",
      jiraProjectKey: activeConfig?.jiraProjectKey || "",
      jiraJqlQuery: activeConfig?.jiraJqlQuery || "",
      quipAccessToken: activeConfig?.quipAccessToken || "",
      quipFolderId: activeConfig?.quipFolderId || "",
      quipDocumentIds: activeConfig?.quipDocumentIds || "",
      emailSender: activeConfig?.emailSender || "",
      emailRecipients: activeConfig?.emailRecipients || "",
      microsoftClientId: activeConfig?.microsoftClientId || "",
      microsoftClientSecret: activeConfig?.microsoftClientSecret || "",
      microsoftTenantId: activeConfig?.microsoftTenantId || "",
    },
  });

  const saveCredentialsMutation = useMutation({
    mutationFn: async (data: ApiCredentialsData) => {
      const fullConfig = {
        name: activeConfig?.name || "Default Configuration",
        ...data,
        scheduleFrequency: activeConfig?.scheduleFrequency || "daily",
        scheduleTime: activeConfig?.scheduleTime || "08:00",
        includeCharts: activeConfig?.includeCharts ?? true,
        businessDaysOnly: activeConfig?.businessDaysOnly ?? true,
        maxRetryAttempts: activeConfig?.maxRetryAttempts || 3,
        retryDelaySeconds: activeConfig?.retryDelaySeconds || 30,
        notifyOnFailure: activeConfig?.notifyOnFailure ?? true,
        dateRangeDays: activeConfig?.dateRangeDays || 7,
        isActive: activeConfig?.isActive ?? true,
      };

      if (activeConfig?.id) {
        return apiRequest("PUT", `/api/configurations/${activeConfig.id}`, fullConfig);
      } else {
        return apiRequest("POST", "/api/configurations", fullConfig);
      }
    },
    onSuccess: () => {
      toast({
        title: "Credentials saved",
        description: "Your API credentials have been updated successfully.",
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
        description: `${service} API connection verified.`,
      });
      setTestingConnection(null);
      queryClient.invalidateQueries({ queryKey: ["/api/status"] });
    },
    onError: (error: any, { service }) => {
      toast({
        title: "Connection failed",
        description: `${service}: ${error.message}`,
        variant: "destructive",
      });
      setTestingConnection(null);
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
          projectKey: formData.jiraProjectKey,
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

  const onSubmit = (data: ApiCredentialsData) => {
    saveCredentialsMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          <div>Loading API settings...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-foreground">API Settings</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Configure your TestRail, Jira, Quip, and Outlook integrations
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Button 
                onClick={form.handleSubmit(onSubmit)}
                disabled={saveCredentialsMutation.isPending}
                data-testid="button-save-credentials"
              >
                <Key className="w-4 h-4 mr-2" />
                {saveCredentialsMutation.isPending ? 'Saving...' : 'Save Credentials'}
              </Button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-auto p-6">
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
                      TestRail API Integration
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
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                      Jira API Integration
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
                      name="jiraProjectKey"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Project Key</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="PROJ" 
                              {...field} 
                              data-testid="input-jira-project-key"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  </div>
                  <FormField
                    control={form.control}
                    name="jiraJqlQuery"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>JQL Query (Optional)</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="project = PROJ AND status != Closed" 
                            {...field} 
                            data-testid="textarea-jira-jql"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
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
                      Quip API Integration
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
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </form>
          </Form>
        </main>
      </div>
    </div>
  );
}