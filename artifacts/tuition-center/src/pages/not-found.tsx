import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { GraduationCap } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[hsl(222,47%,11%)] via-[hsl(222,47%,18%)] to-[hsl(222,47%,24%)] flex items-center justify-center p-4">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-500/20 rounded-2xl mb-6">
          <GraduationCap className="w-9 h-9 text-blue-400" />
        </div>
        <h1 className="text-7xl font-black text-white mb-3">404</h1>
        <h2 className="text-xl font-semibold text-blue-200 mb-2">Page Not Found</h2>
        <p className="text-blue-300/70 text-sm mb-8 max-w-xs mx-auto">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <Link href="/">
          <Button className="bg-blue-500 hover:bg-blue-600 text-white font-semibold gap-2">
            Return to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}
