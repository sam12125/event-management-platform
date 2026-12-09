import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Signup() {
  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const logoFile = watch("logo")?.[0];

  const onSubmit = async (data) => {
    setError("");
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("name", data.name);
      fd.append("email", data.email);
      fd.append("phone", data.phone);
      fd.append("password", data.password);
      if (data.description) fd.append("description", data.description);
      if (data.logo?.length) fd.append("logo", data.logo[0]);

      await signup(fd);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const field = "w-full border rounded p-2";
  const err = (name) => errors[name] && <p className="text-red-500 text-sm">{errors[name].message}</p>;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-8">
      <form onSubmit={handleSubmit(onSubmit)} className="w-full max-w-md bg-white p-8 rounded-xl shadow space-y-4">
        <h1 className="text-2xl font-bold">Create Organization Account</h1>
        {error && <p className="bg-red-50 text-red-600 text-sm p-2 rounded">{error}</p>}

        <div>
          <input placeholder="Organization name" className={field}
            {...register("name", { required: "Name is required", minLength: { value: 2, message: "Name is too short" } })} />
          {err("name")}
        </div>
        <div>
          <input type="email" placeholder="Email" className={field}
            {...register("email", { required: "Email is required" })} />
          {err("email")}
        </div>
        <div>
          <input placeholder="Phone" className={field}
            {...register("phone", { required: "Phone is required", pattern: { value: /^[0-9+\-\s]{10,15}$/, message: "Invalid phone" } })} />
          {err("phone")}
        </div>
        <div>
          <input type="password" placeholder="Password (min 8 characters)" className={field}
            {...register("password", { required: "Password is required", minLength: { value: 8, message: "At least 8 characters" } })} />
          {err("password")}
        </div>
        <div>
          <textarea placeholder="Description (optional)" rows={3} className={field} {...register("description")} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Organization logo (optional, max 2 MB)</label>
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className={field}
            {...register("logo", {
              validate: (files) =>
                !files?.length ||
                (/^image\//.test(files[0].type) && files[0].size <= 2 * 1024 * 1024) ||
                "Choose an image under 2 MB",
            })} />
          {err("logo")}
          {logoFile && /^image\//.test(logoFile.type) && (
            <img src={URL.createObjectURL(logoFile)} alt="Logo preview" className="mt-2 h-16 w-16 rounded object-cover border" />
          )}
        </div>

        <button disabled={submitting} className="w-full bg-indigo-600 text-white py-2 rounded hover:bg-indigo-700 disabled:opacity-60">
          {submitting ? "Creating account..." : "Sign up"}
        </button>
        <p className="text-sm text-center">
          Already registered? <Link to="/login" className="text-indigo-600">Login</Link>
        </p>
      </form>
    </div>
  );
}