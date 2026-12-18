import { useState, type ReactNode } from "react";

import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
    NavLink,
    Outlet,
    useNavigate,
    useLocation
} from "react-router-dom";

import LoginPage from "./pages/LoginPage";
import BooksPage from "./pages/BookPage";
import MyBorrowingPage from "./pages/BorrowLogPage";

function ProtectedRoute({ children }: { children: ReactNode }) {
    const token = localStorage.getItem("token");

    if (!token) {
        return <Navigate to="/" replace />;
    }

    return <>{children}</>;
}

function DashboardLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const navigate = useNavigate();
    const location = useLocation();

    const handleLogout = () => {
        localStorage.removeItem("token");
        navigate("/", { replace: true });
    };

    const menuItems = [
        {
            name: "Books",
            path: "/books",
            icon: "📚"
        },
        {
            name: "My Borrowing / Return",
            path: "/my-borrowing",
            icon: "🔄"
        }
    ];

    return (
        <div className="min-h-screen bg-gray-100">

            {/* Mobile overlay */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-40 bg-black/50 md:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-gray-900 text-white transition-transform duration-300 ${
                    sidebarOpen
                        ? "translate-x-0"
                        : "-translate-x-full md:translate-x-0"
                }`}
            >
                {/* Logo */}
                <div className="flex h-16 items-center justify-between border-b border-gray-700 px-6">
                    <h1 className="text-xl font-bold">
                        📚 My Library
                    </h1>

                    <button
                        className="text-2xl text-gray-400 hover:text-white md:hidden"
                        onClick={() => setSidebarOpen(false)}
                    >
                        &times;
                    </button>
                </div>

                {/* Navigation */}
                <nav className="flex-1 space-y-2 p-4">
                    <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                        Main Menu
                    </p>

                    {menuItems.map(item => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            onClick={() => setSidebarOpen(false)}
                            className={({ isActive }) =>
                                `flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition ${
                                    isActive
                                        ? "bg-blue-600 text-white"
                                        : "text-gray-300 hover:bg-gray-800 hover:text-white"
                                }`
                            }
                        >
                            <span className="text-lg">
                                {item.icon}
                            </span>

                            {item.name}
                        </NavLink>
                    ))}
                </nav>

                {/* Logout */}
                <div className="border-t border-gray-700 p-4">
                    <button
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-red-400 hover:bg-gray-800 hover:text-red-300"
                    >
                        <span>🚪</span>
                        Logout
                    </button>
                </div>
            </aside>

            {/* Main content */}
            <div className="min-h-screen md:ml-64">

                {/* Top navigation */}
                <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-gray-200 bg-white px-4 shadow-sm md:px-6">

                    {/* Hamburger */}
                    <button
                        onClick={() => setSidebarOpen(true)}
                        className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 md:hidden"
                        aria-label="Open navigation menu"
                    >
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-6 w-6"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M4 6h16M4 12h16M4 18h16"
                            />
                        </svg>
                    </button>

                    <div className="flex-1">
                        <h2 className="font-semibold text-gray-800">
                            {location.pathname === "/borrow"
                                ? "Borrow Books"
                                : "Books Management"}
                        </h2>
                    </div>

                    <span className="text-sm text-gray-500">
                        Library Dashboard
                    </span>
                </header>

                {/* Page content */}
                <main className="p-0">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

function App() {
    return (
        <BrowserRouter>
            <Routes>
                {/* Login */}
                <Route path="/" element={<LoginPage />} />

                {/* Protected dashboard */}
                <Route
                    element={
                        <ProtectedRoute>
                            <DashboardLayout />
                        </ProtectedRoute>
                    }
                >

                <Route path="/books" element={<BooksPage />} />
                <Route path="/my-borrowing" element={<MyBorrowingPage />} />
                    
                </Route>

                {/* Unknown routes */}
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;