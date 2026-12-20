import { BrowserRouter, NavLink, Route, Routes } from "react-router-dom";
import {
  LayoutGrid,
  UtensilsCrossed,
  ReceiptText,
  BookOpenCheck,
  BarChart3,
  Settings as SettingsIcon,
  Hotel
} from "lucide-react";

import POS from "./pages/POS";
import Tables from "./pages/Tables";
import Orders from "./pages/Orders";
import Menu from "./pages/Menu";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";

const NAV_ITEMS = [
  { to: "/", label: "POS Billing", icon: LayoutGrid, end: true },
  { to: "/tables", label: "Tables", icon: UtensilsCrossed },
  { to: "/orders", label: "Orders", icon: ReceiptText },
  { to: "/menu", label: "Menu", icon: BookOpenCheck },
  { to: "/reports", label: "Reports", icon: BarChart3 },
  { to: "/settings", label: "Settings", icon: SettingsIcon }
];

function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <aside className="app-sidebar no-print">
          {/* <div className="brand-logo" title="Hotel Billing POS">
            <Hotel size={22} />
            <span>HotelPOS</span>
          </div> */}

          <nav className="sidebar-nav">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `nav-link ${isActive ? "active" : ""}`
                  }
                >
                  <Icon size={20} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </aside>

        <main className="app-main">
          <Routes>
            <Route path="/" element={<POS />} />
            <Route path="/tables" element={<Tables />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/menu" element={<Menu />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
