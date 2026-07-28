import { useNavigate } from "react-router-dom";
import { Activity, LayoutDashboard, Cog, FileText, Bell, BookOpen, ArrowRight, Sparkles } from "lucide-react";
import Button from "../components/ui/Button";

const FEATURES = [
  {
    icon: Activity,
    title: "Prédiction intelligente",
    description:
      "Anticipez les pannes grâce à un modèle de machine learning analysant température, vibration, pression et régime horaire.",
  },
  {
    icon: LayoutDashboard,
    title: "Dashboard en temps réel",
    description:
      "Visualisez l'état du parc machines, la répartition des risques et l'évolution des indicateurs clés en un coup d'œil.",
  },
  {
    icon: Cog,
    title: "Gestion du parc machines",
    description:
      "Suivez chaque équipement (dragline, bulldozer, chargeuse...) avec son état, son site et son historique.",
  },
  {
    icon: FileText,
    title: "Rapports & historique",
    description:
      "Consultez l'historique complet des prédictions et téléchargez un rapport PDF détaillé après chaque analyse.",
  },
  {
    icon: Bell,
    title: "Alertes automatiques",
    description: "Recevez une notification dès qu'une machine passe en état de surveillance ou critique.",
  },
  {
    icon: BookOpen,
    title: "Documentation technique",
    description:
      "Accédez aux fiches des processus d'extraction du phosphate et aux recommandations de maintenance.",
  },
];

export default function About() {
  const navigate = useNavigate();

  return (
    <div className="relative min-h-screen bg-gray-50 overflow-hidden">
      {/* Formes flottantes décoratives */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-brand-200/40 blur-3xl animate-float" />
        <div className="absolute top-1/3 -right-32 w-[28rem] h-[28rem] rounded-full bg-brand-300/30 blur-3xl animate-float-slow" />
        <div className="absolute bottom-0 left-1/4 w-80 h-80 rounded-full bg-brand-100/50 blur-3xl animate-float" />
      </div>

      <div className="relative z-10">
        <header className="sticky top-0 z-20 flex items-center justify-between px-6 sm:px-12 lg:px-20 py-5 w-full bg-gray-50/70 backdrop-blur-md animate-fade-in">
          <div className="flex items-center gap-3">
            <img
              src="/images/logo.png"
              alt="OCP"
              className="w-9 h-9 rounded-lg shadow-soft transition-transform duration-300 hover:rotate-6 hover:scale-105 object-cover"
            />
            <div>
              <p className="text-sm font-bold text-gray-800 leading-tight">OCP</p>
              <p className="text-[11px] text-gray-500 leading-tight">Maintenance Prédictive</p>
            </div>
          </div>
          <Button size="sm" onClick={() => navigate("/login")}>
            Se connecter
          </Button>
        </header>

        <section className="w-full text-center px-6 sm:px-12 lg:px-20 pt-14 pb-16">
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-medium border border-brand-100 mb-6 animate-fade-in-up"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-500 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-600" />
            </span>
            <Sparkles size={12} />
            Plateforme intelligente de maintenance prédictive
          </div>

          <h1
            className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-brand-800 via-brand-600 to-brand-800 bg-[length:200%_auto] animate-gradient animate-fade-in-up"
            style={{ animationDelay: "80ms" }}
          >
            Anticipez les pannes avant qu'elles n'arrivent
          </h1>

          <p
            className="text-gray-500 mt-4 text-base sm:text-lg lg:text-xl max-w-3xl mx-auto animate-fade-in-up"
            style={{ animationDelay: "160ms" }}
          >
            OCP Maintenance Prédictive combine le suivi du parc machines et l'intelligence artificielle pour évaluer
            l'état des équipements miniers et prévenir les arrêts imprévus.
          </p>

          <div className="animate-fade-in-up" style={{ animationDelay: "240ms" }}>
            <Button size="md" className="mt-8 group" onClick={() => navigate("/login")}>
              Accéder à la plateforme
              <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-1" />
            </Button>
          </div>
        </section>

        <section className="w-full px-6 sm:px-12 lg:px-20 pb-20">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-5">
            {FEATURES.map(({ icon: Icon, title, description }, i) => (
              <div
                key={title}
                className="group bg-white rounded-xl border border-gray-200 shadow-soft p-5 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card hover:border-brand-200 animate-fade-in-up"
                style={{ animationDelay: `${280 + i * 90}ms` }}
              >
                <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center mb-3 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                  <Icon size={20} />
                </div>
                <h3 className="font-semibold text-gray-800 mb-1">{title}</h3>
                <p className="text-sm text-gray-500">{description}</p>
              </div>
            ))}
          </div>
        </section>

        <footer className="text-center text-xs text-gray-400 pb-8 px-6">
          OCP Maintenance Prédictive — Plateforme de suivi et de prédiction de l'état des machines
        </footer>
      </div>
    </div>
  );
}
