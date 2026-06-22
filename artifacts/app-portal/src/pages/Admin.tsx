import { useState, useRef } from "react";
import { App, useListApps, useDeleteApp, useUpdateApp, getListAppsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AppFormModal } from "@/components/admin/AppFormModal";
import { CATEGORY_LABELS } from "@/lib/constants";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, Upload, Loader2, UserPlus, LayoutGrid, Users } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { useMe } from "@/hooks/use-me";

type Tab = "apps" | "users";

export default function Admin() {
  const [tab, setTab] = useState<Tab>("apps");
  const { data: me } = useMe();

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

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);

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
    } catch {
      toast({ title: "Upload failed", variant: "destructive" });
    } finally {
      setUploadingId(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviting(true);
    try {
      const res = await fetch("/api/users/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Invite failed", description: json.error, variant: "destructive" });
      } else {
        toast({ title: "Invitation sent", description: `An invite email was sent to ${inviteEmail.trim()}` });
        setInviteEmail("");
      }
    } catch {
      toast({ title: "Invite failed", description: "Network error", variant: "destructive" });
    } finally {
      setInviting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold font-serif">Admin Panel</h1>
            <p className="text-muted-foreground mt-1">Manage applications and users.</p>
          </div>
        </div>

        <div className="flex gap-1 mb-6 border-b border-border">
          <button
            data-testid="tab-apps"
            onClick={() => setTab("apps")}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              tab === "apps"
                ? "border-[#F7BE68] text-[#F7BE68]"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            Applications
          </button>
          {me?.isAdmin && (
            <button
              data-testid="tab-users"
              onClick={() => setTab("users")}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                tab === "users"
                  ? "border-[#F7BE68] text-[#F7BE68]"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <Users className="w-4 h-4" />
              Invite Users
            </button>
          )}
        </div>

        {tab === "apps" && (
          <>
            <div className="flex justify-end mb-4">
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
                    apps?.map((app) => (
                      <TableRow key={app.id} data-testid={`row-app-${app.id}`}>
                        <TableCell className="font-medium">
                          {app.name}
                          {app.version && (
                            <span className="ml-2 text-xs text-muted-foreground font-mono">v{app.version}</span>
                          )}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {CATEGORY_LABELS[app.category]}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">{app.appType}</Badge>
                        </TableCell>
                        <TableCell>
                          {app.appType === "web" ? (
                            app.url
                              ? <Badge variant="secondary" className="bg-green-500/10 text-green-500">Active</Badge>
                              : <Badge variant="secondary">No URL</Badge>
                          ) : (
                            app.downloadUrl
                              ? <Badge variant="secondary" className="bg-blue-500/10 text-blue-500">Available</Badge>
                              : <Badge variant="secondary">No File</Badge>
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
                                    {uploadingId === app.id
                                      ? <Loader2 className="w-4 h-4 animate-spin" />
                                      : <Upload className="w-4 h-4" />}
                                  </label>
                                </Button>
                              </div>
                            )}
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => handleEdit(app)}
                              data-testid={`btn-edit-${app.id}`}
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => setDeleteId(app.id)}
                              className="text-destructive hover:text-destructive"
                              data-testid={`btn-delete-${app.id}`}
                            >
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
          </>
        )}

        {tab === "users" && me?.isAdmin && (
          <div className="max-w-lg">
            <div className="border rounded-lg bg-card p-6 space-y-5">
              <div>
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-[#F7BE68]" />
                  Invite a Team Member
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Send an invitation to a Strinteg email address. The recipient will receive
                  a link to create their account and access the portal.
                </p>
              </div>

              <form onSubmit={handleInvite} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="invite-email">Email address</Label>
                  <div className="flex gap-2">
                    <Input
                      id="invite-email"
                      data-testid="input-invite-email"
                      type="email"
                      placeholder="colleague@strinteg.com"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      disabled={inviting}
                      className="flex-1"
                    />
                    <Button
                      type="submit"
                      data-testid="btn-send-invite"
                      disabled={inviting || !inviteEmail.trim()}
                      className="bg-[#F7BE68] text-[#1a1820] hover:bg-[#f9cd85] font-semibold shrink-0"
                    >
                      {inviting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Send Invite"}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Only <span className="font-mono">@strinteg.com</span> addresses are accepted.
                  </p>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>

      {modalOpen && (
        <AppFormModal open={modalOpen} onOpenChange={setModalOpen} app={selectedApp} />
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
              onClick={(e) => { e.preventDefault(); handleDeleteConfirm(); }}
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
