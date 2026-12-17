import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: "",
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || "Erro inesperado na aplicação.";
    try {
      const parsed = JSON.parse(readable);
      if (parsed && typeof parsed.error === "string") {
        readable = `${parsed.operationType?.toUpperCase() || "FIRESTORE"} (${
          parsed.path || "desconhecido"
        }): ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return {
      hasError: true,
      message: readable,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("AuraGEO ErrorBoundary:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#09090B] text-[#FAFAFA] flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-xl border border-[#27272A] bg-[#121215] p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-red-400">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <h1 className="text-base font-semibold text-[#FAFAFA]">
                Falha de sincronização ou permissão
              </h1>
            </div>
            <p className="text-xs leading-relaxed text-[#A1A1AA]">
              Ocorreu um erro ao ler ou gravar os dados da conta na nuvem. Detalhe técnico registrado:
            </p>
            <div className="rounded-lg border border-[#27272A] bg-[#09090B] p-3 font-mono text-[11px] text-[#E4E4E7] break-words">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#6366F1] px-4 text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Recarregar plataforma</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
