import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Show, SignIn, SignUp } from "@clerk/react";
import { Toaster } from "@/components/ui/sonner";
import ClerkAuthProvider from "@/components/auth/ClerkAuthProvider";
import AppShell from "@/components/AppShell";
import Landing from "@/pages/Landing";
import Studio from "@/pages/Studio";
import Library from "@/pages/Library";

function Protected({ children }: { children: ReactNode }) {
  return (
    <>
      <Show when="signed-in">{children}</Show>
      <Show when="signed-out">
        <Navigate to="/sign-in" replace />
      </Show>
    </>
  );
}

function AuthPage({ children }: { children: ReactNode }) {
  return <div className="flex min-h-[calc(100vh-56px)] items-center justify-center px-4 py-10">{children}</div>;
}

// One <Route> per page in src/pages; BrowserRouter already wraps this in main.tsx.
export default function App() {
  return (
    <ClerkAuthProvider>
      <AppShell>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route
            path="/sign-in/*"
            element={
              <AuthPage>
                <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" withSignUp />
              </AuthPage>
            }
          />
          <Route
            path="/sign-up/*"
            element={
              <AuthPage>
                <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" />
              </AuthPage>
            }
          />
          <Route path="/studio" element={<Protected><Studio /></Protected>} />
          <Route path="/studio/:id" element={<Protected><Studio /></Protected>} />
          <Route path="/library" element={<Protected><Library /></Protected>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
      <Toaster richColors />
    </ClerkAuthProvider>
  );
}
