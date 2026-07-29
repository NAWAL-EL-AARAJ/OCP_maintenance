import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import {
  Activity,
  LayoutDashboard,
  Cog,
  FileText,
  Bell,
  BookOpen,
  ArrowRight,
  Sparkles,
  ChevronDown,
  Mountain,
  Factory,
  Ship,
  Wheat,
} from "lucide-react";
import Button from "../components/ui/Button";
import Hero3D from "../components/Hero3D";

gsap.registerPlugin(ScrollTrigger);

// Colle ici le lien/chemin de la vidéo cinématique générée avec Higgsfield
// (ex: "/videos/hero.mp4", à placer dans frontend/public/videos/). Tant que
// c'est vide, un fond animé de secours (dégradé + halos + particules) s'affiche.
const HERO_VIDEO_URL = "";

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

const MOTES = Array.from({ length: 8 }).map((_, i) => ({
  left: `${20 + ((i * 47) % 60)}%`,
  top: `${55 + ((i * 31) % 30)}%`,
  size: 4 + (i % 3) * 2,
  duration: 9 + (i % 5) * 1.4,
  delay: i * 0.9,
}));

export default function About() {
  const navigate = useNavigate();
  const rootRef = useRef(null);
  const headerRef = useRef(null);
  const progressRef = useRef(null);
  const ambientRef = useRef(null);
  const glowRef = useRef(null);
  const heroRef = useRef(null);
  const auraRef = useRef(null);
  const logoTiltRef = useRef(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lenis;
    let rafCallback;
    let onPointerMove;
    let onPointerLeave;
    const stage = heroRef.current;

    const ctx = gsap.context(() => {
      if (!reduce) {
        lenis = new Lenis({
          duration: 1.15,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
        });
        lenis.on("scroll", ScrollTrigger.update);
        rafCallback = (time) => lenis.raf(time * 1000);
        gsap.ticker.add(rafCallback);
        gsap.ticker.lagSmoothing(0);
      }

      // Barre de progression + header hide/show
      ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (self) => {
          if (progressRef.current) progressRef.current.style.transform = `scaleX(${self.progress})`;
          if (headerRef.current) {
            headerRef.current.classList.toggle("bg-gray-950/80", self.scroll() > 40);
            if (self.scroll() > 140) {
              headerRef.current.style.transform = self.direction === 1 ? "translateY(-115%)" : "translateY(0)";
            } else {
              headerRef.current.style.transform = "translateY(0)";
            }
          }
        },
      });

      // Ambiance de fond tweenée par section (mood discret, pas de flip brutal)
      rootRef.current.querySelectorAll("[data-ambient]").forEach((sec) => {
        const color = sec.dataset.ambient;
        const glowOpacity = parseFloat(sec.dataset.glow || "0.4");
        const apply = () => {
          gsap.to(ambientRef.current, { backgroundColor: color, duration: 1.1, overwrite: "auto" });
          gsap.to(glowRef.current, { opacity: glowOpacity, duration: 1.1, overwrite: "auto" });
        };
        ScrollTrigger.create({ trigger: sec, start: "top 65%", end: "bottom 35%", onEnter: apply, onEnterBack: apply });
      });

      if (!reduce) {
        // Entrée cinématique du hero
        gsap
          .timeline({ defaults: { ease: "power3.out" } })
          .fromTo(
            ".hero-logo",
            { opacity: 0, scale: 0.4, y: 60, rotate: -18, filter: "blur(18px)" },
            { opacity: 1, scale: 1, y: 0, rotate: 0, filter: "blur(0px)", duration: 1.4 },
            0.1
          )
          .fromTo(".hero-badge", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.7 }, 0.65)
          .fromTo(
            ".hero-title",
            { opacity: 0, y: 30, filter: "blur(10px)" },
            { opacity: 1, y: 0, filter: "blur(0px)", duration: 1.1 },
            0.8
          )
          .fromTo(".hero-sub", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.7 }, 1.15)
          .fromTo(".hero-cta", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.7 }, 1.35)
          .fromTo(".hero-scrollcue", { opacity: 0 }, { opacity: 1, duration: 0.6 }, 1.6);

        // Le hero s'estompe/monte en sortant à l'écran
        gsap.to(".hero-content", {
          scrollTrigger: { trigger: "#hero", start: "top top", end: "78% top", scrub: true },
          y: -60,
          opacity: 0,
          ease: "none",
        });
        gsap.to(auraRef.current, {
          scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom top", scrub: true },
          scale: 1.45,
          opacity: 0,
          ease: "none",
        });

        // Parallax 3D au pointeur sur le logo + halo
        if (stage && logoTiltRef.current && auraRef.current) {
          onPointerMove = (e) => {
            const r = stage.getBoundingClientRect();
            const nx = (e.clientX - r.left) / r.width - 0.5;
            const ny = (e.clientY - r.top) / r.height - 0.5;
            gsap.to(logoTiltRef.current, { rotateY: nx * 16, rotateX: -ny * 12, duration: 0.4, overwrite: true });
            gsap.to(auraRef.current, { x: -nx * 44, y: -ny * 32, duration: 0.6, overwrite: true });
          };
          onPointerLeave = () => {
            gsap.to(logoTiltRef.current, { rotateY: 0, rotateX: 0, duration: 0.6 });
            gsap.to(auraRef.current, { x: 0, y: 0, duration: 0.6 });
          };
          stage.addEventListener("pointermove", onPointerMove);
          stage.addEventListener("pointerleave", onPointerLeave);
        }

        // Révélations au scroll (cartes stats / sites / features)
        rootRef.current.querySelectorAll(".reveal").forEach((el, i) => {
          gsap.fromTo(
            el,
            { opacity: 0, y: 30 },
            {
              opacity: 1,
              y: 0,
              duration: 0.8,
              ease: "power2.out",
              delay: (i % 6) * 0.06,
              scrollTrigger: { trigger: el, start: "top 90%", once: true },
            }
          );
        });

        // Effet Ken Burns (parallax marqué) sur les photos pleine largeur
        rootRef.current.querySelectorAll(".kb-img").forEach((img) => {
          gsap.fromTo(
            img,
            { scale: 1.35, yPercent: -10 },
            {
              scale: 1.05,
              yPercent: 10,
              ease: "none",
              scrollTrigger: { trigger: img.closest(".kb-section"), start: "top bottom", end: "bottom top", scrub: true },
            }
          );
        });

        // Titres qui se dévoilent en balayage (clip-path) au scroll
        rootRef.current.querySelectorAll(".reveal-title").forEach((el) => {
          gsap.fromTo(
            el,
            { clipPath: "inset(0 0 100% 0)", opacity: 0, y: 16 },
            {
              clipPath: "inset(0 0 0% 0)",
              opacity: 1,
              y: 0,
              duration: 1,
              ease: "power3.out",
              scrollTrigger: { trigger: el, start: "top 85%", once: true },
            }
          );
        });
      } else {
        gsap.set(".hero-logo, .hero-badge, .hero-title, .hero-sub, .hero-cta, .hero-scrollcue, .reveal, .reveal-title", {
          opacity: 1,
          y: 0,
          scale: 1,
          rotate: 0,
          clipPath: "none",
        });
      }
    }, rootRef);

    const onLoad = () => ScrollTrigger.refresh();
    window.addEventListener("load", onLoad);
    if (document.fonts?.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());

    return () => {
      window.removeEventListener("load", onLoad);
      if (stage && onPointerMove) stage.removeEventListener("pointermove", onPointerMove);
      if (stage && onPointerLeave) stage.removeEventListener("pointerleave", onPointerLeave);
      if (rafCallback) gsap.ticker.remove(rafCallback);
      if (lenis) lenis.destroy();
      ctx.revert();
    };
  }, []);

  return (
    <div ref={rootRef} className="relative min-h-screen bg-gray-50">
      {/* ---------- Intro 3D (torus knot, scroll-reactive) ---------- */}
      <Hero3D />

      {/* Calques cinématiques fixes */}
      <div ref={ambientRef} className="fixed inset-0 -z-30 bg-gray-50" />
      <div
        ref={glowRef}
        className="fixed inset-0 -z-20 pointer-events-none opacity-40"
        style={{
          background: "radial-gradient(120% 90% at 50% 0%, rgba(255,255,255,0.9), rgba(238,251,243,0) 60%)",
        }}
      />
      <div
        className="fixed inset-0 -z-10 pointer-events-none opacity-[0.025] mix-blend-multiply"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
      <div ref={progressRef} className="fixed top-0 inset-x-0 h-[3px] z-50 bg-brand-500 origin-left scale-x-0" />

      {/* Header fixe, glass sombre */}
      <header
        ref={headerRef}
        className="fixed top-0 inset-x-0 z-40 flex items-center justify-between px-6 sm:px-12 lg:px-20 py-4 backdrop-blur-md border-b border-white/10 transition-transform duration-500"
      >
        <div className="flex items-center gap-3">
          <img
            src="/images/logo-cutout.png"
            alt="OCP"
            className="w-8 h-8 object-contain transition-transform duration-300 hover:rotate-6 hover:scale-105"
          />
          <div>
            <p className="text-sm font-bold text-white leading-tight">OCP</p>
            <p className="text-[11px] text-gray-400 leading-tight">Maintenance Prédictive</p>
          </div>
        </div>
        <Button size="sm" onClick={() => navigate("/login")}>
          Se connecter
        </Button>
      </header>

      {/* ---------- HERO cinématique ---------- */}
      <section id="hero" ref={heroRef} className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gray-950">
        <div className="absolute inset-0">
          {HERO_VIDEO_URL ? (
            <video autoPlay muted loop playsInline className="absolute inset-0 w-full h-full object-cover">
              <source src={HERO_VIDEO_URL} type="video/mp4" />
            </video>
          ) : (
            <div className="absolute inset-0 bg-gray-950">
              <img
                src="/images/hero-bg.png"
                alt=""
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div ref={auraRef} className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[44rem] h-[44rem] rounded-full bg-brand-600/25 blur-[120px]" />
              <div className="absolute inset-0 overflow-hidden pointer-events-none">
                {MOTES.slice(0, 5).map((m, i) => (
                  <span
                    key={i}
                    className="absolute rounded-full bg-brand-300"
                    style={{
                      left: m.left,
                      top: m.top,
                      width: m.size,
                      height: m.size,
                      filter: "blur(0.5px)",
                      animation: `mote ${m.duration}s linear infinite`,
                      animationDelay: `${m.delay}s`,
                    }}
                  />
                ))}
              </div>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-gray-50" />
        </div>

        <div className="hero-content relative z-10 text-center px-6 max-w-4xl mx-auto" style={{ perspective: "1200px" }}>
          <div ref={logoTiltRef} style={{ transformStyle: "preserve-3d" }}>
            <img
              src="/images/logo-cutout.png"
              alt="OCP"
              className="hero-logo w-28 h-28 mx-auto mb-6 object-contain"
              style={{ filter: "drop-shadow(0 0 40px rgba(21,128,85,0.65))" }}
            />
          </div>

          <div className="hero-badge inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-sm text-white text-xs font-medium border border-white/20 mb-6">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-400" />
            </span>
            <Sparkles size={12} />
            IA · Maintenance Prédictive · Groupe OCP
          </div>

          <h1 className="hero-title text-4xl sm:text-5xl lg:text-7xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-brand-200 to-white bg-[length:200%_auto] animate-gradient">
            Anticipez les pannes avant qu'elles n'arrivent
          </h1>

          <p className="hero-sub text-gray-300 mt-5 text-base sm:text-lg lg:text-xl max-w-2xl mx-auto">
            L'intelligence artificielle au service du parc machines OCP — du gisement à l'engrais, anticipez chaque
            arrêt avant qu'il ne coûte cher.
          </p>

          <div className="hero-cta flex flex-col sm:flex-row items-center justify-center gap-3 mt-9">
            <Button size="md" className="group" onClick={() => navigate("/login")}>
              Accéder à la plateforme
              <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-1" />
            </Button>
            <button
              onClick={() => navigate("/login")}
              className="px-4 py-2.5 rounded-lg text-sm font-medium text-white border border-white/25 hover:bg-white/10 transition-colors"
            >
              Se connecter
            </button>
          </div>
        </div>

        <div className="hero-scrollcue absolute bottom-8 left-1/2 -translate-x-1/2 text-white/40 animate-bounce">
          <ChevronDown size={22} />
        </div>
      </section>

      {/* ---------- Statistiques ---------- */}
      <section className="relative px-6 sm:px-12 lg:px-20 py-20" data-ambient="#fafaf9" data-glow="0.35">
        <div className="max-w-5xl mx-auto">
          <p className="reveal text-xs tracking-[0.3em] uppercase text-brand-600 font-semibold mb-3">01 — Impact</p>
          <h2 className="reveal-title text-2xl sm:text-3xl font-bold text-gray-800 tracking-tight mb-10 max-w-xl">
            Une ressource qui pèse à l'échelle mondiale
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {STATS.map((s) => (
              <div key={s.label} className="reveal text-center bg-white rounded-xl border border-gray-200 shadow-soft p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-card">
                <p className="text-3xl sm:text-4xl font-bold text-brand-700 tracking-tight">{s.value}</p>
                <p className="text-xs sm:text-sm text-gray-500 mt-2 leading-snug">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Le phosphate au service de l'agriculture (plein écran, Ken Burns) ---------- */}
      <section className="kb-section relative h-[85vh] min-h-[520px] overflow-hidden" data-ambient="#111713" data-glow="0.2">
        <img src="/images/agriculture1.png" alt="Champ cultivé" className="kb-img absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" />
        <div className="relative z-10 h-full flex flex-col justify-center px-6 sm:px-12 lg:px-20 max-w-2xl">
          <p className="reveal text-xs tracking-[0.3em] uppercase text-brand-300 font-semibold mb-3 flex items-center gap-2">
            <Wheat size={13} />
            02 — Du sol au champ
          </p>
          <h2 className="reveal-title text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight mb-5">
            Le phosphate, un nutriment essentiel pour nourrir le monde
          </h2>
          <p className="reveal text-gray-200 text-sm sm:text-base leading-relaxed mb-4 max-w-xl">
            Transformé en engrais (DAP, MAP, TSP), le phosphate extrait par OCP est épandu dans les champs pour
            apporter aux cultures le phosphore dont elles ont besoin pour croître — l'un des trois nutriments
            essentiels de l'agriculture, avec l'azote et le potassium.
          </p>
          <p className="reveal text-gray-300 text-sm sm:text-base leading-relaxed max-w-xl">
            De la mine marocaine jusqu'au sol d'un agriculteur, quelque part dans le monde, cette chaîne de valeur
            participe directement à la sécurité alimentaire mondiale.
          </p>
        </div>
      </section>

      {/* ---------- Nos sites ---------- */}
      <section className="relative px-6 sm:px-12 lg:px-20 py-20" data-ambient="#fafaf9" data-glow="0.35">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <p className="reveal text-xs tracking-[0.3em] uppercase text-brand-600 font-semibold mb-3">03 — Implantation</p>
            <h2 className="reveal-title text-2xl sm:text-3xl font-bold text-gray-800 tracking-tight">
              Un dispositif industriel réparti sur tout le Maroc
            </h2>
            <p className="reveal text-gray-500 mt-2 text-sm sm:text-base">
              De l'extraction à l'export, chaque site joue un rôle précis dans la chaîne de valeur
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {SITES.map((s) => (
              <div key={s.category} className="reveal bg-white rounded-xl border border-gray-200 shadow-soft p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-card">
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

      {/* ---------- Extraction (Ken Burns) ---------- */}
      <section className="kb-section relative h-[85vh] min-h-[520px] overflow-hidden" data-ambient="#111713" data-glow="0.2">
        <img src="/images/decapage.png" alt="Décapage" className="kb-img absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        <div className="absolute left-6 right-6 sm:left-12 lg:left-20 bottom-12 max-w-lg">
          <p className="reveal text-xs tracking-[0.3em] uppercase text-brand-300 font-semibold mb-3">04 — Le procédé</p>
          <h2 className="reveal-title text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight mb-3">
            De la roche brute au produit valorisé
          </h2>
          <p className="reveal text-gray-200 text-sm sm:text-base">
            Foration, sautage, décapage, criblage, transformation... découvrez chaque étape en détail dans la
            documentation technique de la plateforme.
          </p>
        </div>
      </section>

      {/* ---------- Fonctionnalités ---------- */}
      <section className="relative px-6 sm:px-12 lg:px-20 py-20" data-ambient="#fafaf9" data-glow="0.35">
        <div className="text-center mb-10">
          <p className="reveal text-xs tracking-[0.3em] uppercase text-brand-600 font-semibold mb-3">05 — La plateforme</p>
          <h2 className="reveal-title text-2xl sm:text-3xl font-bold text-gray-800 tracking-tight">Une plateforme complète</h2>
          <p className="reveal text-gray-500 mt-2 text-sm sm:text-base">
            Tout ce qu'il faut pour piloter la maintenance prédictive du parc machines
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-6xl mx-auto">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="reveal group bg-white rounded-xl border border-gray-200 shadow-soft p-5 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card hover:border-brand-200"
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

      {/* ---------- CTA final ---------- */}
      <section className="relative px-6 sm:px-12 lg:px-20 py-24 overflow-hidden bg-gray-950" data-ambient="#0d4530" data-glow="0.2">
        <img
          src="/images/cta-bg.png"
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-brand-900/40 via-brand-900/60 to-gray-950/90" />
        <div className="relative z-10 max-w-3xl mx-auto text-center">
          <p className="reveal text-xs tracking-[0.3em] uppercase text-brand-200 font-semibold mb-3">06 — Rejoindre</p>
          <h2 className="reveal-title text-2xl sm:text-3xl font-bold text-white tracking-tight mb-3">Prêt à anticiper les pannes ?</h2>
          <p className="reveal text-brand-100/80 text-sm sm:text-base mb-8">
            Connecte-toi à la plateforme pour suivre ton parc machines en temps réel.
          </p>
          <Button size="md" className="reveal group !bg-white !text-brand-800 hover:!bg-brand-50" onClick={() => navigate("/login")}>
            Accéder à la plateforme
            <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-1" />
          </Button>
        </div>
      </section>

      <footer className="relative text-center text-xs text-gray-400 py-8 px-6 bg-gray-50">
        OCP Maintenance Prédictive — Plateforme de suivi et de prédiction de l'état des machines
      </footer>
    </div>
  );
}
