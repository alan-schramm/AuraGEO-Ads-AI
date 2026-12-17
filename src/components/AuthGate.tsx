import { useState } from "react";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../lib/firebase";
import { SalesLandingPage } from "./SalesLandingPage";

export function AuthGate() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Não foi possível entrar.";
      if (msg.includes("popup-closed-by-user")) {
        setError("Janela de login fechada antes da conclusão.");
      } else if (msg.includes("popup-blocked")) {
        setError(
          "O navegador bloqueou o popup de login. Libere popups para este endereço e tente novamente."
        );
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SalesLandingPage
      loading={loading}
      error={error}
      onGoogleLogin={handleGoogleLogin}
    />
  );
}

