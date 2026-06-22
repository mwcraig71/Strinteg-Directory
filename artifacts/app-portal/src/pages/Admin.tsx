import { useState, useRef } from "react";
import { App, useListApps, useDeleteApp, useUpdateApp, getListAppsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";
import { AppFormModal } from "@/components/admin/AppFormModal";
import { CATEGORY_LABELS } from "@/lib/constants";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, Upload, Loader2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";

export default function Admin() {
  const { data: apps, isLoading } = useListApps();
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState<App | null>(null);
  
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const deleteApp = useDeleteApp();
  const updateApp = useUpdateApp();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingId, setUploadingId] = useState<number | null>(null);

  const handleAdd = () => {
    setSelectedApp(null);
    setModalOpen(true);
  };

  const handleEdit = (app: App) => {
    setSelectedApp(app);
    setModalOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (!deleteId) return;
    deleteApp.mutate({ id: deleteId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAppsQueryKey() });
        queryClient.invalidateQueries({ queryKey: ["/api/apps/by-category"] });
        toast({ title: "App deleted" });
        setDeleteId(null);
      },
      onError: () => {
        toast({ title: "Failed to delete app", variant: "destructive" });
      }
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, id: number) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingId(id);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`/api/apps/${id}/upload`, { method: "POST", body: formData });
      if (!res.ok) throw new Error("Upload failed");
      const json = await res.json();
      
      updateApp.mutate({ id, data: { downloadUrl: json.downloadUrl } }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAppsQueryKey() });
          toast({ title: "File uploaded successfully" });
        }
      });
    } catch (err) {
      toast({ title: "Upload failed", variant: "destructive" });
    } finally {
      setUploadingId(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold font-serif">Admin Panel</h1>
            <p className="text-muted-foreground mt-1">Manage applications in the portal directory.</p>
          </div>
          <Button onClick={handleAdd} data-testid="btn-add-app" className="bg-primary hover:bg-primary/90">
            <Plus className="w-4 h-4 mr-2" /> Add App
          </Button>
        </div>

        <div className="border rounded-md bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : apps?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                    No applications found.
                  </TableCell>
                </TableRow>
              ) : (
                apps?.map(app => (
                  <TableRow key={app.id}>
                    <TableCell className="font-medium">
                      {app.name}
                      {app.version && <span className="ml-2 text-xs text-muted-foreground font-mono">v{app.version}</span>}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {CATEGORY_LABELS[app.category]}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">{app.appType}</Badge>
                    </TableCell>
                    <TableCell>
                      {app.appType === "web" ? (
                        app.url ? <Badge variant="secondary" className="bg-green-500/10 text-green-500">Active</Badge> : <Badge variant="secondary">No URL</Badge>
                      ) : (
                        app.downloadUrl ? <Badge variant="secondary" className="bg-blue-500/10 text-blue-500">Available</Badge> : <Badge variant="secondary">No File</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {app.appType === "executable" && (
                          <div className="relative">
                            <input 
                              type="file" 
                              className="hidden" 
                              id={`upload-${app.id}`}
                              onChange={(e) => handleFileChange(e, app.id)}
                              disabled={uploadingId === app.id}
                            />
                            <Button 
                              variant="outline" 
                              size="icon" 
                              asChild
                              className={`cursor-pointer ${uploadingId === app.id ? "opacity-50" : ""}`}
                            >
                              <label htmlFor={`upload-${app.id}`}>
                                {uploadingId === app.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                              </label>
                            </Button>
                          </div>
                        )}
                        <Button variant="outline" size="icon" onClick={() => handleEdit(app)} data-testid={`btn-edit-${app.id}`}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="outline" size="icon" onClick={() => setDeleteId(app.id)} className="text-destructive hover:text-destructive" data-testid={`btn-delete-${app.id}`}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </main>

      {modalOpen && (
        <AppFormModal 
          open={modalOpen} 
          onOpenChange={setModalOpen} 
          app={selectedApp} 
        />
      )}

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the application. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteApp.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={(e) => {
                e.preventDefault();
                handleDeleteConfirm();
              }}
              disabled={deleteApp.isPending}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              {deleteApp.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Delete App
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
