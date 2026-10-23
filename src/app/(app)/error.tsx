"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import { ErrorState } from "@/components/error-state";
import { Button } from "@/components/ui/button";

// Renders inside the app shell, so the nav stays usable when one page fails.
export default function AppError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorState
      code="Error"
      title="Couldn't load this page"
      body="Your data is safe. This is usually a connection hiccup — try again."
    >
      <Button onClick={retry}>Try again</Button>
      <Button href="/dashboard" variant="outline">
        Go to dashboard
      </Button>
    </ErrorState>
  );
}
