import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { insertConfigurationSchema } from "@shared/schema";
import { z } from "zod";
import { CheckCircle, Settings, Plus, Mail, FileText } from "lucide-react";

const configFormSchema = insertConfigurationSchema.extend({
  emailRecipients: z.string().min(1, "At least one recipient is required"),
});

type ConfigFormData = z.infer<typeof configFormSchema>;

export function ConfigurationPanel() {
  const { toast } = useToast();
  const [testingConnection, setTestingConnection] = useState<string | null>(null);

  const { data: activeConfig, isLoading } = useQuery({
    queryKey: ["/api/configurations/active"],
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
      if (activeConfig?.id) {
        return apiRequest("PUT", `/api/configurations/${activeConfig.id}`, data);
      } else {
        return apiRequest("POST", "/api/configurations", data);
      }
    },
    onSuccess: () => {
      toast({
        title: "Configuration saved",
        description: "Your settings have been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/configurations"] });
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

  const onSubmit = (data: ConfigFormData) => {
    saveConfigMutation.mutate(data);
  };

  if (isLoading) {
    return <div>Loading configuration...</div>;
  }

  return (
    <div className="space-y-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* TestRail Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
                  <CheckCircle className="w-5 h-5 text-blue-600" />
                </div>
                TestRail Integration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="testrailUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Server URL</FormLabel>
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
                          placeholder="Project ID" 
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
                      <FormLabel>Username</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Email address" 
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
                          placeholder="API Key" 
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
                {testingConnection === 'testrail' ? 'Testing...' : 'Test Connection'}
              </Button>
            </CardContent>
          </Card>

          {/* Jira Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center mr-3">
                  <Plus className="w-5 h-5 text-indigo-600" />
                </div>
                Jira Integration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="jiraUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Instance URL</FormLabel>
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
                      <FormLabel>Username</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Email address" 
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
                          placeholder="API Token" 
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
                {testingConnection === 'jira' ? 'Testing...' : 'Test Connection'}
              </Button>
            </CardContent>
          </Card>

          {/* Quip Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center mr-3">
                  <FileText className="w-5 h-5 text-emerald-600" />
                </div>
                Quip Integration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="quipAccessToken"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Access Token</FormLabel>
                    <FormControl>
                      <Input 
                        type="password" 
                        placeholder="Quip access token" 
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
                          placeholder="Comma separated IDs" 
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
                {testingConnection === 'quip' ? 'Testing...' : 'Test Connection'}
              </Button>
            </CardContent>
          </Card>

          {/* Email Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center mr-3">
                  <Mail className="w-5 h-5 text-orange-600" />
                </div>
                Email Settings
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
                          placeholder="Tenant ID" 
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
                          placeholder="Application ID" 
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
                          placeholder="Client secret" 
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
                    <FormLabel>Recipients</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="qa-team@company.com, manager@company.com" 
                        {...field} 
                        data-testid="textarea-email-recipients"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Schedule Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center mr-3">
                  <Settings className="w-5 h-5 text-purple-600" />
                </div>
                Schedule Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="scheduleFrequency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Frequency</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-schedule-frequency">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="daily">Daily</SelectItem>
                          <SelectItem value="weekly">Weekly</SelectItem>
                          <SelectItem value="bi-weekly">Bi-weekly</SelectItem>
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
                      <FormLabel>Time</FormLabel>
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
              </div>
              
              <div className="space-y-3">
                <FormField
                  control={form.control}
                  name="includeCharts"
                  render={({ field }) => (
                    <FormItem className="flex items-center space-x-2">
                      <FormControl>
                        <Switch 
                          checked={field.value} 
                          onCheckedChange={field.onChange}
                          data-testid="switch-include-charts"
                        />
                      </FormControl>
                      <FormLabel>Include charts and visualizations</FormLabel>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="businessDaysOnly"
                  render={({ field }) => (
                    <FormItem className="flex items-center space-x-2">
                      <FormControl>
                        <Switch 
                          checked={field.value} 
                          onCheckedChange={field.onChange}
                          data-testid="switch-business-days"
                        />
                      </FormControl>
                      <FormLabel>Send only on business days</FormLabel>
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button 
              type="submit" 
              disabled={saveConfigMutation.isPending}
              data-testid="button-save-configuration"
            >
              {saveConfigMutation.isPending ? 'Saving...' : 'Save Configuration'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
