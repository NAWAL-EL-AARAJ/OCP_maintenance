import { useNavigate } from "react-router-dom";
import {
  Activity,
  LayoutDashboard,
  Cog,
  FileText,
  Bell,
  BookOpen,
  ArrowRight,
  Sparkles,
  Mountain,
  Factory,
  Ship,
  Wheat,
} from "lucide-react";
import Button from "../components/ui/Button";

const STATS = [
  { value: "70%+", label: "des réserves mondiales de phosphate" },
  { value: "~1/3", label: "du marché mondial du phosphate" },
  { value: "3", label: "sites miniers en activité" },
  { value: "2", label: "sites de transformation chimique" },
];

const SITES = [
  {
    category: "Extraction",
    icon: Mountain,
    places: ["Khouribga — site historique", "Gantour (Benguerir, Youssoufia)", "Boucraa — provinces du Sud"],
  },
  { category: "Transformation", icon: Factory, places: ["Jorf Lasfar", "Safi"] },
  {
    category: "Export",
    icon: Ship,
    places: ["Casablanca", "Safi", "El Jadida", "Laâyoune (Boucraa)"],
  },
];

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
    <div className="min-h-screen bg-gray-50">
      {/* ---------- Header ---------- */}
      <header className="sticky top-0 z-40 flex items-center justify-between px-6 sm:px-12 lg:px-20 py-4 bg-white/90 backdrop-blur-sm border-b border-gray-200">
        <div className="flex items-center gap-3">
          <img src="/images/logo.png" alt="OCP" className="w-8 h-8 rounded-lg object-cover" />
          <div>
            <p className="text-sm font-bold text-gray-800 leading-tight">OCP</p>
            <p className="text-[11px] text-gray-500 leading-tight">Maintenance Prédictive</p>
          </div>
        </div>
        <Button size="sm" onClick={() => navigate("/login")}>
          Se connecter
        </Button>
      </header>

      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-50 to-gray-50 py-20 px-6 text-center">
        <div className="relative z-10 max-w-3xl mx-auto">
          <img src="/images/logo.png" alt="OCP" className="w-20 h-20 mx-auto mb-6 rounded-2xl shadow-lifted object-cover" />

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-100 text-brand-700 text-xs font-medium border border-brand-200 mb-5">
            <Sparkles size={12} />
            IA · Maintenance Prédictive · Groupe OCP
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-gray-800 mb-4">
            Anticipez les pannes avant qu'elles n'arrivent
          </h1>

          <p className="text-gray-600 text-base sm:text-lg max-w-2xl mx-auto mb-8">
            L'intelligence artificielle au service du parc machines OCP — du gisement à l'engrais, anticipez chaque
            arrêt avant qu'il ne coûte cher.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button size="md" className="group" onClick={() => navigate("/login")}>
              Accéder à la plateforme
              <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-1" />
            </Button>
            <button
              onClick={() => navigate("/login")}
              className="px-4 py-2.5 rounded-lg text-sm font-medium text-gray-700 border border-gray-300 hover:bg-white transition-colors"
            >
              Se connecter
            </button>
          </div>
        </div>
      </section>

      {/* ---------- Statistiques ---------- */}
      <section className="px-6 sm:px-12 lg:px-20 py-16">
        <div className="max-w-5xl mx-auto">
          <p className="text-xs tracking-[0.2em] uppercase text-brand-600 font-semibold mb-3">Impact</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 tracking-tight mb-10 max-w-xl">
            Une ressource qui pèse à l'échelle mondiale
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {STATS.map((s) => (
              <div
                key={s.label}
                className="text-center bg-white rounded-xl border border-gray-200 shadow-soft p-6 transition-shadow hover:shadow-card"
              >
                <p className="text-3xl sm:text-4xl font-bold text-brand-700 tracking-tight">{s.value}</p>
                <p className="text-xs sm:text-sm text-gray-500 mt-2 leading-snug">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Agriculture ---------- */}
      <section className="px-6 sm:px-12 lg:px-20 py-16 bg-white">
        <div className="max-w-2xl mx-auto text-center">
          <p className="text-xs tracking-[0.2em] uppercase text-brand-600 font-semibold mb-3 flex items-center justify-center gap-2">
            <Wheat size={13} />
            Du sol au champ
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 tracking-tight mb-4">
            Le phosphate, un nutriment essentiel pour nourrir le monde
          </h2>
          <p className="text-gray-600 text-sm sm:text-base leading-relaxed mb-3">
            Transformé en engrais (DAP, MAP, TSP), le phosphate extrait par OCP est épandu dans les champs pour
            apporter aux cultures le phosphore dont elles ont besoin pour croître.
          </p>
          <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
            De la mine marocaine jusqu'au sol d'un agriculteur, quelque part dans le monde, cette chaîne de valeur
            participe directement à la sécurité alimentaire mondiale.
          </p>
        </div>
      </section>

      {/* ---------- Nos sites ---------- */}
      <section className="px-6 sm:px-12 lg:px-20 py-16">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <p className="text-xs tracking-[0.2em] uppercase text-brand-600 font-semibold mb-3">Implantation</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 tracking-tight">
              Un dispositif industriel réparti sur tout le Maroc
            </h2>
            <p className="text-gray-500 mt-2 text-sm sm:text-base">
              De l'extraction à l'export, chaque site joue un rôle précis dans la chaîne de valeur
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {SITES.map((s) => (
              <div
                key={s.category}
                className="bg-white rounded-xl border border-gray-200 shadow-soft p-5 transition-shadow hover:shadow-card"
              >
                <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center mb-3">
                  <s.icon size={20} />
                </div>
                <h3 className="font-semibold text-gray-800 mb-2">{s.category}</h3>
                <ul className="space-y-1.5">
                  {s.places.map((p) => (
                    <li key={p} className="text-sm text-gray-500">
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Extraction ---------- */}
      <section className="px-6 sm:px-12 lg:px-20 py-16 bg-white">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div className="order-2 md:order-1">
            <p className="text-xs tracking-[0.2em] uppercase text-brand-600 font-semibold mb-3">Le procédé</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 tracking-tight mb-4">
              De la roche brute au produit valorisé
            </h2>
            <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
              Foration, sautage, décapage, criblage, transformation... découvrez chaque étape en détail dans la
              documentation technique de la plateforme.
            </p>
          </div>
          <img
            src="/images/decapage.png"
            alt="Décapage"
            className="order-1 md:order-2 w-full h-64 md:h-80 object-cover rounded-xl"
          />
        </div>
      </section>

      {/* ---------- Fonctionnalités ---------- */}
      <section className="px-6 sm:px-12 lg:px-20 py-16">
        <div className="text-center mb-10">
          <p className="text-xs tracking-[0.2em] uppercase text-brand-600 font-semibold mb-3">La plateforme</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 tracking-tight">Une plateforme complète</h2>
          <p className="text-gray-500 mt-2 text-sm sm:text-base">
            Tout ce qu'il faut pour piloter la maintenance prédictive du parc machines
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-6xl mx-auto">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="bg-white rounded-xl border border-gray-200 shadow-soft p-5 transition-shadow hover:shadow-card"
            >
              <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center mb-3">
                <Icon size={20} />
              </div>
              <h3 className="font-semibold text-gray-800 mb-1">{title}</h3>
              <p className="text-sm text-gray-500">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- CTA final ---------- */}
      <section className="relative px-6 sm:px-12 lg:px-20 py-16 overflow-hidden bg-gray-950">
        <img src="/images/cta-bg.png" alt="" className="absolute inset-0 w-full h-full object-cover opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-b from-brand-900/50 via-brand-900/60 to-gray-950/90" />
        <div className="relative z-10 max-w-3xl mx-auto text-center">
          <p className="text-xs tracking-[0.2em] uppercase text-brand-200 font-semibold mb-3">Rejoindre</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mb-3">Prêt à anticiper les pannes ?</h2>
          <p className="text-brand-100/80 text-sm sm:text-base mb-8">
            Connecte-toi à la plateforme pour suivre ton parc machines en temps réel.
          </p>
          <Button size="md" className="group !bg-white !text-brand-800 hover:!bg-brand-50" onClick={() => navigate("/login")}>
            Accéder à la plateforme
            <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-1" />
          </Button>
        </div>
      </section>

      <footer className="text-center text-xs text-gray-400 py-8 px-6 bg-gray-50">
        OCP Maintenance Prédictive — Plateforme de suivi et de prédiction de l'état des machines
      </footer>
    </div>
  );
}
