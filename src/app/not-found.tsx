import { ErrorState } from "@/components/error-state";
import { Button } from "@/components/ui/button";

// "/" sends logged-in users on to /dashboard, so one link works for everyone.
export default function NotFound() {
  return (
    <ErrorState code="404" title="This page doesn't exist" body="The link may be broken, or the page may have moved.">
      <Button href="/" iconRight="arrow-right">
        Back to Nook
      </Button>
    </ErrorState>
  );
}
