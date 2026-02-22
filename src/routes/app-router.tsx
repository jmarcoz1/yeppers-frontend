import { Navigate, Route, Routes } from "react-router-dom";

import { AuthPage } from "@/features/auth/auth-page";
import { useAuth } from "@/features/auth/auth-context";
import { DashboardPage } from "@/features/dashboard/dashboard-page";
import { EndpointPage } from "@/features/endpoints/endpoint-page";
import { MicroservicePage } from "@/features/microservices/microservice-page";
import { JoinPage } from "@/features/projects/join-page";
import { ProjectPage } from "@/features/projects/project-page";
import { AppLayout } from "@/routes/app-layout";

function Protected({ children }: { children: JSX.Element }): JSX.Element {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export function AppRouter(): JSX.Element {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage />} />
      <Route path="/join/:token" element={<JoinPage />} />

      <Route
        element={
          <Protected>
            <AppLayout />
          </Protected>
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/projects/:projectId" element={<ProjectPage />} />
        <Route path="/microservices/:microserviceId" element={<MicroservicePage />} />
        <Route path="/endpoints/:endpointId" element={<EndpointPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
