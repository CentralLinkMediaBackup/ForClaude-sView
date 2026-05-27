import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, createRootRouteWithContext, HeadContent, Scripts } from "@tanstack/react-router";
import { Toaster } from "sonner";
import appCss from "../styles.css?url";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/components/AuthProvider";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Edwin Bernal's Financial Hub" },
      { name: "description", content: "Personal finance command center for Zack Bernal." },
      { property: "og:title", content: "Edwin Bernal's Financial Hub" },
      { name: "twitter:title", content: "Edwin Bernal's Financial Hub" },
      { property: "og:description", content: "Personal finance command center for Zack Bernal." },
      { name: "twitter:description", content: "Personal finance command center for Zack Bernal." },
      { property: "og:image", content: "https://storage.googleapis.com/gpt-engineer-file-uploads/attachments/og-images/848aa3ba-7fac-4e25-9b0f-5b5d88fa3a6a" },
      { name: "twitter:image", content: "https://storage.googleapis.com/gpt-engineer-file-uploads/attachments/og-images/848aa3ba-7fac-4e25-9b0f-5b5d88fa3a6a" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  shellComponent: ({ children }) => (
    <html lang="en" className="dark">
      <head><HeadContent /></head>
      <body>{children}<Scripts /></body>
    </html>
  ),
  component: () => {
    const { queryClient } = Route.useRouteContext();
    return (
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <Outlet />
            <Toaster theme="dark" position="top-right" />
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    );
  },
});
