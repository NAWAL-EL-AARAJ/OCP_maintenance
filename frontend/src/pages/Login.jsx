import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Field, Input } from "../components/ui/Field";
import Button from "../components/ui/Button";
import Alert from "../components/ui/Alert";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.detail || "Une erreur est survenue, réessayez plus tard");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-gray-50 p-4 overflow-hidden">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-20 -left-20 w-80 h-80 rounded-full bg-brand-200/40 blur-3xl animate-float" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-brand-300/30 blur-3xl animate-float-slow" />
      </div>

      <div className="relative z-10 bg-white p-8 rounded-2xl shadow-lifted w-full max-w-md border-t-4 border-brand-700 animate-scale-in">
        <div className="text-center mb-8">
          <img
            src="/images/logo.png"
            alt="OCP"
            className="w-14 h-14 mx-auto mb-4 rounded-xl shadow-soft transition-transform duration-300 hover:rotate-6 hover:scale-105 object-cover"
          />
          <h1 className="text-2xl font-bold text-gray-800 tracking-tight">OCP Maintenance Prédictive</h1>
          <p className="text-gray-500 text-sm mt-1">Connectez-vous à votre espace</p>
        </div>

        {error && <Alert type="error" className="mb-4">{error}</Alert>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Email">
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="admin@ocp.com"
            />
          </Field>

          <Field label="Mot de passe">
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
            />
          </Field>

          <Button type="submit" loading={loading} fullWidth>
            {loading ? "Connexion..." : "Se connecter"}
          </Button>
        </form>
      </div>
    </div>
  );
}
