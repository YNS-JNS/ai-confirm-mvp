/* Point d'entrée : auth → coquille applicative → pages. */

import type { ReactNode } from "react";
import { Shell } from "./components/Shell";
import { ToastHost } from "./components/ui";
import { AuthPage } from "./pages/AuthPage";
import { DashboardPage } from "./pages/DashboardPage";
import { InboxPage } from "./pages/InboxPage";
import { OrderDetailPage } from "./pages/OrderDetailPage";
import { OrdersPage } from "./pages/OrdersPage";
import { SettingsPage } from "./pages/SettingsPage";
import { WorkflowsPage } from "./pages/WorkflowsPage";
import { useAuth, useRoute } from "./state";

export default function App() {
  const auth = useAuth();
  const route = useRoute();

  let content: ReactNode;
  if (!auth) {
    content = <AuthPage />;
  } else {
    switch (route.page) {
      case "orders":
        content = <OrdersPage />;
        break;
      case "order":
        content = <OrderDetailPage orderId={route.orderId} />;
        break;
      case "inbox":
        content = <InboxPage key={route.orderId ?? "inbox"} initialOrderId={route.orderId} />;
        break;
      case "workflows":
        content = <WorkflowsPage />;
        break;
      case "settings":
        content = <SettingsPage />;
        break;
      default:
        content = <DashboardPage />;
    }
    content = <Shell>{content}</Shell>;
  }

  return (
    <div className="h-full">
      {content}
      <ToastHost />
    </div>
  );
}
