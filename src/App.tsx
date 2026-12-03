import { lazy, Suspense, useEffect, useState } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
 import { ThemeProvider } from "@/hooks/useTheme";
import ProtectedRoute from "./components/ProtectedRoute";
import { I18nProvider } from "@/hooks/useI18n";
import Navbar from "./components/Navbar";
import GoogleOneTap from "./components/GoogleOneTap";
import InfoBar from "./components/home/InfoBar";
import HeaderUserControls from "./components/HeaderUserControls";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";

const Stories = lazy(() => import("./pages/Stories"));
const StoryDetail = lazy(() => import("./pages/StoryDetail"));
const Gallery = lazy(() => import("./pages/Gallery"));
const Videos = lazy(() => import("./pages/Videos"));
const Submit = lazy(() => import("./pages/Submit"));
const Login = lazy(() => import("./pages/Login"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const CryptoTracker = lazy(() => import("./pages/CryptoTracker"));
const Utilities = lazy(() => import("./pages/Utilities"));
const Explorer = lazy(() => import("./pages/Explorer"));

const ChatbotWidget = lazy(() => import("@/components/chatbot/ChatbotWidget"));

/**
 * Mounts the (lazy) chatbot only once the browser is idle or the user first
 * interacts (scroll / pointer / keydown), whichever comes first.
 */
const DeferredChatbot = () => {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (ready) return;
    const events = ["scroll", "pointerdown", "keydown"] as const;
    let idleHandle: number | undefined;
    let timeoutHandle: number | undefined;

    const cleanup = () => {
      events.forEach(e => window.removeEventListener(e, trigger));
      if (idleHandle !== undefined && typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleHandle);
      if (timeoutHandle !== undefined) window.clearTimeout(timeoutHandle);
    };
    const trigger = () => {
      cleanup();
      setReady(true);
    };

    events.forEach(e => window.addEventListener(e, trigger, { passive: true, once: true }));
    if (typeof window.requestIdleCallback === "function") {
      idleHandle = window.requestIdleCallback(trigger, { timeout: 5000 });
    } else {
      timeoutHandle = window.setTimeout(trigger, 3000);
    }
    return cleanup;
  }, [ready]);

  if (!ready) return null;
  return (
    <Suspense fallback={null}>
      <ChatbotWidget />
    </Suspense>
  );
};

const RouteFallback = () => (
  <div className="flex items-center justify-center py-24" role="status" aria-label="Đang tải">
    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
  </div>
);

const queryClient = new QueryClient();

const AppLayout = () => {
  const location = useLocation();
  const isDashboard = location.pathname === "/dashboard";
  const isHome = location.pathname === "/";

  return (
    <div className="min-h-screen flex flex-col bg-background overflow-x-clip">
      {!isHome && <InfoBar />}
      <div className="relative flex-1 flex flex-col">
        {isHome ? (
          <>
            <div className="absolute top-0 left-0 right-0 z-40 bg-gradient-to-b from-black/65 via-black/30 to-transparent text-white">
              <InfoBar rightSlot={<HeaderUserControls variant="light" />} />
            </div>
            <Navbar />
          </>
        ) : (
          <Navbar />
        )}
        <main className={`flex-1 ${isHome || isDashboard ? "" : "pt-[88px]"}`}>
          <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/stories" element={<Stories />} />
            <Route path="/story/:id" element={<StoryDetail />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/videos" element={<Videos />} />
            <Route path="/crypto" element={<CryptoTracker />} />
            <Route path="/utilities" element={<Utilities />} />
            <Route path="/explorer" element={<Explorer />} />
            <Route path="/submit" element={<Submit />} />
            <Route path="/login" element={<Login />} />
            <Route 
              path="/dashboard" 
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              } 
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
        </main>
      </div>
      {!isDashboard && <Footer />}
      {!isDashboard && <DeferredChatbot />}
    </div>
  );
};

const AppContent = () => {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <GoogleOneTap />
            <AppContent />
          </TooltipProvider>
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
