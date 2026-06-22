import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useCreateApp, useUpdateApp, getListAppsQueryKey, App, AppCategory, AppType } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { CATEGORY_LABELS } from "@/lib/constants";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  category: z.nativeEnum(AppCategory),
  appType: z.nativeEnum(AppType),
  url: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  downloadUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  version: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface AppFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  app?: App | null;
}

export function AppFormModal({ open, onOpenChange, app }: AppFormModalProps) {
  const isEditing = !!app;
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: app?.name || "",
      description: app?.description || "",
      category: app?.category || "general",
      appType: app?.appType || "web",
      url: app?.url || "",
      downloadUrl: app?.downloadUrl || "",
      version: app?.version || "",
    },
  });

  const createApp = useCreateApp();
  const updateApp = useUpdateApp();

  const isPending = createApp.isPending || updateApp.isPending;

  function onSubmit(values: FormValues) {
    const data = {
      ...values,
      url: values.url || undefined,
      downloadUrl: values.downloadUrl || undefined,
      description: values.description || undefined,
      version: values.version || undefined,
    };

    if (isEditing) {
      updateApp.mutate({ id: app.id, data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAppsQueryKey() });
          queryClient.invalidateQueries({ queryKey: ["/api/apps/by-category"] });
          toast({ title: "App updated successfully" });
          onOpenChange(false);
        },
        onError: (err) => {
          toast({ title: "Failed to update app", variant: "destructive" });
        }
      });
    } else {
      createApp.mutate({ data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAppsQueryKey() });
          queryClient.invalidateQueries({ queryKey: ["/api/apps/by-category"] });
          toast({ title: "App created successfully" });
          onOpenChange(false);
        },
        onError: (err) => {
          toast({ title: "Failed to create app", variant: "destructive" });
        }
      });
    }
  }

  const selectedType = form.watch("appType");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Application" : "Add Application"}</DialogTitle>
          <DialogDescription>
            {isEditing ? "Update the details for this application." : "Fill in the details to add a new application to the portal."}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Strinteg Bridge Designer" {...field} data-testid="input-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Brief description of the app" {...field} value={field.value || ""} data-testid="input-description" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-category">
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                          <SelectItem key={key} value={key}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="appType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-type">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="web">Web App</SelectItem>
                        <SelectItem value="executable">Executable</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {selectedType === "web" && (
              <FormField
                control={form.control}
                name="url"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Launch URL</FormLabel>
                    <FormControl>
                      <Input placeholder="https://..." {...field} value={field.value || ""} data-testid="input-url" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {selectedType === "executable" && (
              <FormField
                control={form.control}
                name="downloadUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Download URL</FormLabel>
                    <FormControl>
                      <Input placeholder="https://..." {...field} value={field.value || ""} data-testid="input-download-url" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="version"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Version (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. 1.0.0" {...field} value={field.value || ""} data-testid="input-version" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending} data-testid="btn-submit-app">
                {isEditing ? "Save Changes" : "Create App"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
