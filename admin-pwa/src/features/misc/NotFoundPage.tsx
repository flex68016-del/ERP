import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="text-6xl font-bold text-muted-foreground">404</p>
      <p className="mt-2 text-lg font-medium">Page introuvable</p>
      <Button asChild className="mt-4">
        <Link to="/">Retour au tableau de bord</Link>
      </Button>
    </div>
  );
}
