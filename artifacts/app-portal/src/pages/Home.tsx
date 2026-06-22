import { useListAppsByCategory } from "@workspace/api-client-react";
import { Navbar } from "@/components/layout/Navbar";
import { AppCard } from "@/components/app/AppCard";
import { CATEGORY_LABELS } from "@/lib/constants";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const { data: groups, isLoading } = useListAppsByCategory();

  const categories = Object.keys(CATEGORY_LABELS);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="mb-10 text-center sm:text-left">
          <h1 className="text-4xl font-bold font-serif mb-3 tracking-tight">Strinteg App Portal</h1>
          <p className="text-lg text-muted-foreground max-w-2xl">
            Central repository for structural engineering tools and resources.
          </p>
        </div>

        {isLoading ? (
          <div className="space-y-12">
            {[1, 2, 3].map(i => (
              <div key={i} className="space-y-4">
                <Skeleton className="h-8 w-64" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <Skeleton className="h-48" />
                  <Skeleton className="h-48" />
                  <Skeleton className="h-48" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-12 pb-12">
            {categories.map((catKey, index) => {
              const group = groups?.find(g => g.category === catKey);
              const apps = group?.apps || [];
              
              return (
                <section 
                  key={catKey} 
                  className="animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <h2 className="text-2xl font-bold font-serif mb-6 border-b border-border pb-2 text-foreground/90">
                    {CATEGORY_LABELS[catKey]}
                  </h2>
                  
                  {apps.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                      {apps.map(app => (
                        <AppCard key={app.id} app={app} />
                      ))}
                    </div>
                  ) : (
                    <div className="bg-card/30 border border-dashed border-border rounded-lg p-8 text-center">
                      <p className="text-muted-foreground text-sm">No applications available in this category yet.</p>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
