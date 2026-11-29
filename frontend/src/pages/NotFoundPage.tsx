import { AlertCircle, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center p-6 space-y-4">
      <div className="h-16 w-16 rounded-2xl bg-[var(--error-subtle)] border border-[var(--error)]/25 flex items-center justify-center text-[var(--error)]">
        <AlertCircle className="h-8 w-8" />
      </div>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          Page Not Found
        </h1>
        <p className="text-xs text-[var(--text-secondary)] max-w-sm">
          The requested route does not exist or has been relocated within the curriculum hierarchy.
        </p>
      </div>
      <Link to="/dashboard">
        <Button variant="outline" size="sm">
          <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to Dashboard
        </Button>
      </Link>
    </div>
  );
}
