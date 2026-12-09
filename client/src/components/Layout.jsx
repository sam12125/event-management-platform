import { Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Layout() {
  const { org, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/dashboard" className="font-bold text-indigo-600 text-lg">EventHub</Link>
          <div className="flex items-center gap-3">
            {org.logo && <img src={org.logo} alt="" className="h-8 w-8 rounded-full object-cover border" />}
            <span className="hidden sm:block text-sm text-gray-600">{org.name}</span>
            <button onClick={handleLogout} className="border px-3 py-1 rounded text-sm hover:bg-gray-100">
              Logout
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}