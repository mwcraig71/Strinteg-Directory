import { App } from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, Download } from "lucide-react";

interface AppCardProps {
  app: App;
}

export function AppCard({ app }: AppCardProps) {
  const isWeb = app.appType === "web";
  
  const canLaunch = isWeb && !!app.url;
  const canDownload = !isWeb && !!app.downloadUrl;

  return (
    <Card className="flex flex-col h-full bg-card hover:bg-card/80 transition-colors border-border/50 hover:border-accent/30 group">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start gap-4">
          <CardTitle className="text-lg font-bold group-hover:text-accent transition-colors">{app.name}</CardTitle>
          {app.version && (
            <Badge variant="outline" className="shrink-0 text-xs font-mono text-muted-foreground">
              v{app.version}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2 mt-2">
          <Badge 
            variant="secondary" 
            className={`text-xs ${isWeb ? "bg-[#75D69C]/10 text-[#75D69C]" : "bg-primary/20 text-primary-foreground"}`}
          >
            {isWeb ? "Web App" : "Executable"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="flex-1 pb-4">
        <CardDescription className="text-sm text-muted-foreground line-clamp-3">
          {app.description || "No description provided."}
        </CardDescription>
      </CardContent>
      <CardFooter className="pt-0">
        {isWeb ? (
          <Button 
            asChild={canLaunch} 
            disabled={!canLaunch}
            className={`w-full ${canLaunch ? "bg-[#75D69C] hover:bg-[#75D69C]/80 text-[#1e1e1e]" : ""}`}
            data-testid={`btn-launch-${app.id}`}
          >
            {canLaunch ? (
              <a href={app.url!} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-4 h-4 mr-2" />
                Launch App
              </a>
            ) : (
              <span>Coming Soon</span>
            )}
          </Button>
        ) : (
          <Button 
            asChild={canDownload} 
            disabled={!canDownload}
            variant={canDownload ? "default" : "secondary"}
            className="w-full"
            data-testid={`btn-download-${app.id}`}
          >
            {canDownload ? (
              <a href={app.downloadUrl!} target="_blank" rel="noopener noreferrer" download>
                <Download className="w-4 h-4 mr-2" />
                Download
              </a>
            ) : (
              <span>Not Available</span>
            )}
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
