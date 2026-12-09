import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { org, logout } = useAuth();
  return (
    <div className="p-8">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Welcome, {org.name}</h1>
        <button onClick={logout} className="border px-3 py-1 rounded hover:bg-gray-100">Logout</button>
      </div>
      <p className="mt-4 text-gray-600">Dashboard coming soon.</p>
    </div>
  );
}