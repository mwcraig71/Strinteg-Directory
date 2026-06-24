import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Upload, X, FileArchive } from "lucide-react";
import {
  useCreateApp,
  useUpdateApp,
  useListCategories,
  getListAppsQueryKey,
  getListAppsByCategoryQueryKey,
  App,
  AppType,
  CategoryWithSubs,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  categoryId: z.number({ required_error: "Category is required" }),
  subcategoryId: z.number().optional(),
  appType: z.nativeEnum(AppType),
  url: z.string().url("Must be a valid URL").optional().or(z.literal("")),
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
  const { data: categoriesData } = useListCategories();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: app?.name || "",
      description: app?.description || "",
      categoryId: app?.categoryId ?? undefined,
      subcategoryId: app?.subcategoryId ?? undefined,
      appType: (app?.appType as AppType) || AppType.web,
      url: app?.url || "",
      version: app?.version || "",
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        name: app?.name || "",
        description: app?.description || "",
        categoryId: app?.categoryId ?? undefined,
        subcategoryId: app?.subcategoryId ?? undefined,
        appType: (app?.appType as AppType) || AppType.web,
        url: app?.url || "",
        version: app?.version || "",
      });
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }, [open, app]);

  const selectedCategoryId = form.watch("categoryId");
  const selectedType = form.watch("appType");

  const selectedCategory: CategoryWithSubs | undefined = categoriesData?.find(
    (c) => c.id === selectedCategoryId,
  );

  const subcategories = selectedCategory?.subcategories ?? [];

  useEffect(() => {
    const currentSub = form.getValues("subcategoryId");
    if (currentSub && !subcategories.find((s) => s.id === currentSub)) {
      form.setValue("subcategoryId", undefined);
    }
  }, [selectedCategoryId]);

  const createApp = useCreateApp();
  const updateApp = useUpdateApp();

  const isPending = createApp.isPending || updateApp.isPending || isUploading;

  async function uploadFile(appId: number): Promise<boolean> {
    if (!selectedFile) return true;
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      const res = await fetch(`/api/apps/${appId}/upload`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error("Upload failed");
      return true;
    } catch {
      toast({ title: "App saved but file upload failed. Try uploading again.", variant: "destructive" });
      return false;
    } finally {
      setIsUploading(false);
    }
  }

  function onSubmit(values: FormValues) {
    const data = {
      name: values.name,
      description: values.description || undefined,
      categoryId: values.categoryId,
      subcategoryId: values.subcategoryId ?? null,
      appType: values.appType,
      url: values.appType === "web" ? (values.url || undefined) : undefined,
      version: values.version || undefined,
    };

    const invalidate = () => {
      queryClient.invalidateQueries({ queryKey: getListAppsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListAppsByCategoryQueryKey() });
    };

    if (isEditing) {
      updateApp.mutate({ id: app.id, data }, {
        onSuccess: async () => {
          await uploadFile(app.id);
          invalidate();
          toast({ title: "App updated successfully" });
          onOpenChange(false);
        },
        onError: () => {
          toast({ title: "Failed to update app", variant: "destructive" });
        },
      });
    } else {
      createApp.mutate({ data } as any, {
        onSuccess: async (created) => {
          await uploadFile(created.id);
          invalidate();
          toast({ title: "App created successfully" });
          onOpenChange(false);
        },
        onError: () => {
          toast({ title: "Failed to create app", variant: "destructive" });
        },
      });
    }
  }

  const currentFileName = app?.downloadUrl?.split("/").pop();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Application" : "Add Application"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the details for this application."
              : "Fill in the details to add a new application to the portal."}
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
                    <Textarea
                      placeholder="Brief description of the app"
                      {...field}
                      value={field.value || ""}
                      data-testid="input-description"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="categoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select
                      onValueChange={(v) => field.onChange(Number(v))}
                      value={field.value?.toString()}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-category">
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categoriesData?.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id.toString()}>
                            {cat.name}
                          </SelectItem>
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
                    <Select onValueChange={field.onChange} value={field.value}>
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

            {subcategories.length > 0 && (
              <FormField
                control={form.control}
                name="subcategoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subcategory <span className="text-muted-foreground font-normal">(optional)</span></FormLabel>
                    <Select
                      onValueChange={(v) => field.onChange(v === "none" ? undefined : Number(v))}
                      value={field.value?.toString() ?? "none"}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-subcategory">
                          <SelectValue placeholder="None" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {subcategories.map((sub) => (
                          <SelectItem key={sub.id} value={sub.id.toString()}>
                            {sub.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {selectedType === "web" && (
              <FormField
                control={form.control}
                name="url"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Launch URL</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="https://..."
                        {...field}
                        value={field.value || ""}
                        data-testid="input-url"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {selectedType === "executable" && (
              <FormItem>
                <FormLabel>
                  Executable File
                  <span className="text-muted-foreground font-normal ml-1">(zip recommended)</span>
                </FormLabel>
                <div className="space-y-2">
                  {currentFileName && !selectedFile && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/30 rounded-md px-3 py-2">
                      <FileArchive className="w-4 h-4 shrink-0" />
                      <span className="truncate">Current: {currentFileName}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".zip,.exe,.msi,.dmg,.pkg,.tar,.gz,.7z"
                      className="hidden"
                      id="file-upload-input"
                      data-testid="input-file"
                      onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full justify-start gap-2 text-left font-normal"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        {selectedFile
                          ? selectedFile.name
                          : currentFileName
                            ? "Replace file…"
                            : "Choose file…"}
                      </span>
                    </Button>
                    {selectedFile && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setSelectedFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = "";
                        }}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                  {selectedFile && (
                    <p className="text-xs text-muted-foreground">
                      {(selectedFile.size / 1024 / 1024).toFixed(1)} MB selected
                    </p>
                  )}
                </div>
              </FormItem>
            )}

            <FormField
              control={form.control}
              name="version"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Version <span className="text-muted-foreground font-normal">(optional)</span></FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g. 1.0.0"
                      {...field}
                      value={field.value || ""}
                      data-testid="input-version"
                    />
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
                {isUploading
                  ? "Uploading…"
                  : isPending
                    ? (isEditing ? "Saving…" : "Creating…")
                    : (isEditing ? "Save Changes" : "Create App")}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
