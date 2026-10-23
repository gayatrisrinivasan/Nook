"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import { ErrorState } from "@/components/error-state";
import { Button } from "@/components/ui/button";

// Catches errors on pages outside the app shell: landing, login, signup, onboarding.
export default function Error({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorState code="Error" title="Something went wrong" body="Nook hit an unexpected problem. Try again in a moment.">
      <Button onClick={retry}>Try again</Button>
      <Button href="/" variant="outline">
        Go home
      </Button>
    </ErrorState>
  );
}
