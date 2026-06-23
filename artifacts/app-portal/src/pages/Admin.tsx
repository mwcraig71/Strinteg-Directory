import { useState, useRef } from "react";
import {
  App,
  CategoryWithSubs,
  useListApps,
  useDeleteApp,
  useUpdateApp,
  useListCategories,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
  useCreateSubcategory,
  useDeleteSubcategory,
  getListAppsQueryKey,
  getListAppsByCategoryQueryKey,
  getListCategoriesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AppFormModal } from "@/components/admin/AppFormModal";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Plus, Pencil, Trash2, Upload, Loader2, UserPlus, LayoutGrid, Users, FolderTree,
  ChevronDown, ChevronRight, Check, X,
} from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { useMe } from "@/hooks/use-me";

type Tab = "apps" | "categories" | "users";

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

  const { data: categories, isLoading: catsLoading } = useListCategories();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();
  const createSubcategory = useCreateSubcategory();
  const deleteSubcategory = useDeleteSubcategory();

  const [newCatName, setNewCatName] = useState("");
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [editingCatName, setEditingCatName] = useState("");
  const [expandedCats, setExpandedCats] = useState<Set<number>>(new Set());
  const [newSubName, setNewSubName] = useState<Record<number, string>>({});
  const [deleteCatId, setDeleteCatId] = useState<number | null>(null);
  const [deleteSubId, setDeleteSubId] = useState<number | null>(null);

  const invalidateCategories = () => {
    queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListAppsByCategoryQueryKey() });
  };

  const handleAdd = () => { setSelectedApp(null); setModalOpen(true); };
  const handleEdit = (app: App) => { setSelectedApp(app); setModalOpen(true); };

  const handleDeleteConfirm = () => {
    if (!deleteId) return;
    deleteApp.mutate({ id: deleteId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAppsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListAppsByCategoryQueryKey() });
        toast({ title: "App deleted" });
        setDeleteId(null);
      },
      onError: () => { toast({ title: "Failed to delete app", variant: "destructive" }); },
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
        },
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

  const getCategoryName = (categoryId: number) =>
    categories?.find((c) => c.id === categoryId)?.name ?? String(categoryId);

  const toggleExpand = (id: number) => {
    setExpandedCats((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleCreateCategory = () => {
    const name = newCatName.trim();
    if (!name) return;
    createCategory.mutate({ data: { name } }, {
      onSuccess: () => { invalidateCategories(); setNewCatName(""); toast({ title: "Category created" }); },
      onError: () => { toast({ title: "Failed to create category", variant: "destructive" }); },
    });
  };

  const handleUpdateCategory = (id: number) => {
    const name = editingCatName.trim();
    if (!name) return;
    updateCategory.mutate({ id, data: { name } }, {
      onSuccess: () => { invalidateCategories(); setEditingCatId(null); toast({ title: "Category updated" }); },
      onError: () => { toast({ title: "Failed to update category", variant: "destructive" }); },
    });
  };

  const handleDeleteCategoryConfirm = () => {
    if (!deleteCatId) return;
    deleteCategory.mutate({ id: deleteCatId }, {
      onSuccess: () => {
        invalidateCategories();
        queryClient.invalidateQueries({ queryKey: getListAppsQueryKey() });
        toast({ title: "Category deleted" });
        setDeleteCatId(null);
      },
      onError: () => { toast({ title: "Failed to delete category", variant: "destructive" }); },
    });
  };

  const handleCreateSubcategory = (categoryId: number) => {
    const name = (newSubName[categoryId] ?? "").trim();
    if (!name) return;
    createSubcategory.mutate({ id: categoryId, data: { name } }, {
      onSuccess: () => {
        invalidateCategories();
        setNewSubName((prev) => ({ ...prev, [categoryId]: "" }));
        toast({ title: "Subcategory created" });
      },
      onError: () => { toast({ title: "Failed to create subcategory", variant: "destructive" }); },
    });
  };

  const handleDeleteSubcategoryConfirm = () => {
    if (!deleteSubId) return;
    deleteSubcategory.mutate({ id: deleteSubId }, {
      onSuccess: () => { invalidateCategories(); toast({ title: "Subcategory deleted" }); setDeleteSubId(null); },
      onError: () => { toast({ title: "Failed to delete subcategory", variant: "destructive" }); },
    });
  };

  const tabClass = (t: Tab) =>
    `flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
      tab === t
        ? "border-[#F7BE68] text-[#F7BE68]"
        : "border-transparent text-muted-foreground hover:text-foreground"
    }`;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold font-serif">Admin Panel</h1>
            <p className="text-muted-foreground mt-1">Manage applications, categories, and users.</p>
          </div>
        </div>

        <div className="flex gap-1 mb-6 border-b border-border">
          <button data-testid="tab-apps" onClick={() => setTab("apps")} className={tabClass("apps")}>
            <LayoutGrid className="w-4 h-4" /> Applications
          </button>
          {me?.isAdmin && (
            <button data-testid="tab-categories" onClick={() => setTab("categories")} className={tabClass("categories")}>
              <FolderTree className="w-4 h-4" /> Categories
            </button>
          )}
          {me?.isAdmin && (
            <button data-testid="tab-users" onClick={() => setTab("users")} className={tabClass("users")}>
              <Users className="w-4 h-4" /> Invite Users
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
                          {getCategoryName(app.categoryId)}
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
                            <Button variant="outline" size="icon" onClick={() => handleEdit(app)} data-testid={`btn-edit-${app.id}`}>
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

        {tab === "categories" && me?.isAdmin && (
          <div className="space-y-6 max-w-2xl">
            <div className="border rounded-lg bg-card p-5 space-y-4">
              <h2 className="text-base font-semibold flex items-center gap-2">
                <FolderTree className="w-4 h-4 text-[#F7BE68]" />
                Add New Category
              </h2>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. Foundation Engineering Applications"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleCreateCategory()}
                  disabled={createCategory.isPending}
                  className="flex-1"
                />
                <Button
                  onClick={handleCreateCategory}
                  disabled={createCategory.isPending || !newCatName.trim()}
                  className="bg-[#F7BE68] text-[#1a1820] hover:bg-[#f9cd85] font-semibold shrink-0"
                >
                  {createCategory.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4 mr-1" />Add</>}
                </Button>
              </div>
            </div>

            {catsLoading ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading categories…
              </div>
            ) : (
              <div className="space-y-3">
                {categories?.map((cat) => (
                  <div key={cat.id} className="border rounded-lg bg-card overflow-hidden">
                    <div className="flex items-center gap-2 px-4 py-3">
                      <button
                        onClick={() => toggleExpand(cat.id)}
                        className="text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {expandedCats.has(cat.id)
                          ? <ChevronDown className="w-4 h-4" />
                          : <ChevronRight className="w-4 h-4" />}
                      </button>

                      {editingCatId === cat.id ? (
                        <div className="flex flex-1 items-center gap-2">
                          <Input
                            value={editingCatName}
                            onChange={(e) => setEditingCatName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handleUpdateCategory(cat.id);
                              if (e.key === "Escape") setEditingCatId(null);
                            }}
                            className="h-7 text-sm flex-1"
                            autoFocus
                          />
                          <button onClick={() => handleUpdateCategory(cat.id)} className="text-green-500 hover:text-green-400">
                            <Check className="w-4 h-4" />
                          </button>
                          <button onClick={() => setEditingCatId(null)} className="text-muted-foreground hover:text-foreground">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="flex-1 font-medium text-sm">{cat.name}</span>
                          <span className="text-xs text-muted-foreground mr-2">
                            {cat.subcategories.length} subcategor{cat.subcategories.length === 1 ? "y" : "ies"}
                          </span>
                          <button
                            onClick={() => { setEditingCatId(cat.id); setEditingCatName(cat.name); }}
                            className="text-muted-foreground hover:text-foreground transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteCatId(cat.id)}
                            className="text-muted-foreground hover:text-destructive transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>

                    {expandedCats.has(cat.id) && (
                      <div className="border-t border-border bg-muted/20 px-4 py-3 space-y-2">
                        {cat.subcategories.length === 0 && (
                          <p className="text-xs text-muted-foreground italic">No subcategories yet.</p>
                        )}
                        {cat.subcategories.map((sub) => (
                          <div key={sub.id} className="flex items-center gap-2 text-sm text-muted-foreground">
                            <span className="w-4 h-px bg-border" />
                            <span className="flex-1">{sub.name}</span>
                            <button
                              onClick={() => setDeleteSubId(sub.id)}
                              className="hover:text-destructive transition-colors"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                        <div className="flex gap-2 pt-1">
                          <Input
                            placeholder="New subcategory…"
                            value={newSubName[cat.id] ?? ""}
                            onChange={(e) => setNewSubName((prev) => ({ ...prev, [cat.id]: e.target.value }))}
                            onKeyDown={(e) => e.key === "Enter" && handleCreateSubcategory(cat.id)}
                            className="h-7 text-xs flex-1"
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs px-2"
                            onClick={() => handleCreateSubcategory(cat.id)}
                            disabled={!newSubName[cat.id]?.trim()}
                          >
                            <Plus className="w-3 h-3 mr-1" /> Add
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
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
            <AlertDialogTitle>Delete application?</AlertDialogTitle>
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

      <AlertDialog open={!!deleteCatId} onOpenChange={() => setDeleteCatId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete category?</AlertDialogTitle>
            <AlertDialogDescription>
              This will delete the category and all its subcategories. Apps assigned to this
              category will need to be reassigned. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); handleDeleteCategoryConfirm(); }}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              Delete Category
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deleteSubId} onOpenChange={() => setDeleteSubId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete subcategory?</AlertDialogTitle>
            <AlertDialogDescription>
              Apps in this subcategory will remain but will no longer be grouped under it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); handleDeleteSubcategoryConfirm(); }}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              Delete Subcategory
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
