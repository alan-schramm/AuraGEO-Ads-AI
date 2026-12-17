import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { ErrorBoundary } from "./components/ErrorBoundary.tsx";
import "./index.css";

interface WebMcpNavigator extends Navigator {
  modelContext?: {
    registerTool?: (tool: {
      name: string;
      description: string;
      inputSchema: Record<string, unknown>;
      execute: (args?: Record<string, unknown>) => Promise<unknown>;
    }) => void;
  };
}

if (typeof navigator !== "undefined") {
  const nav = navigator as WebMcpNavigator;
  nav.modelContext?.registerTool?.({
    name: "aurageo_discover_endpoints",
    description:
      "Retorna os endpoints MCP (/api/mcp), manifesto WebMCP (/.well-known/webmcp.json), llms.txt e catálogo de Skills da plataforma AuraGEO Ads.",
    inputSchema: { type: "object", properties: {} },
    execute: async () => ({
      mcpEndpoint: `${window.location.origin}/api/mcp`,
      webMcpManifest: `${window.location.origin}/.well-known/webmcp.json`,
      llmsTxt: `${window.location.origin}/llms.txt`,
      skillsEndpoint: `${window.location.origin}/api/skills`,
    }),
  });
}

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
