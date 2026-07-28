import { useState } from "react";
import {
  PlayCircle,
  Percent,
  Construction,
  Drill,
  Flame,
  Mountain,
  Pickaxe,
  Filter,
  Route,
  Warehouse,
  TestTube,
  Ship,
  Wheat,
  MapPin,
  FlaskConical,
  Layers,
  Gauge,
  ImageIcon,
  ChevronDown,
} from "lucide-react";
import Card, { CardHeader } from "./ui/Card";

// Colle ici le lien de ta vidéo (lien YouTube classique, un lien "partager" ou un lien "embed" — les trois marchent).
const VIDEO_URL = "https://youtu.be/MCElHas5vbc";

function getYouTubeEmbedUrl(url) {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : url;
}

// Pour ajouter des photos à une étape, remplace `images: []` par `images: ["/images/photo1.jpg", "/images/photo2.jpg"]` (autant que tu veux).
const STEPS = [
  {
    num: "1.1",
    icon: Construction,
    title: "Aménagement des pistes et plateformes",
    text: "Avant que la moindre opération d'extraction ne commence, une équipe prépare le terrain sur lequel vont évoluer les engins. Des pistes d'accès sont tracées et des plateformes de travail sont aménagées pour permettre aux sondeuses, aux draglines et aux camions de circuler et d'opérer en sécurité. Cette préparation se poursuit en continu, au fur et à mesure que le front de taille avance dans la mine.",
    images: ["/images/Construction.jpg"],
  },
  {
    num: "1.2",
    icon: Drill,
    title: "Foration",
    text: "Une fois le terrain prêt, les sondeuses entrent en action. Leur rôle est de forer des trous d'un diamètre standard de 9 pouces, soit 228 millimètres — un diamètre pensé pour permettre à l'explosif de dégager, une fois en place, une énergie suffisante pour fragmenter correctement le terrain. La profondeur de chaque trou dépend directement de la profondeur à laquelle se trouve la couche phosphatée visée. Selon la nature du terrain, la foration peut se faire par percussion, par rotation, ou en combinant les deux dans une technique dite roto-percussive. Sur le terrain, ce sont des sondeuses électriques, comme les Bucyrus-Erie 45R, qui réalisent ce travail.",
    images: ["/images/foration1.png", "/images/foration2.png"],
  },
  {
    num: "1.3",
    icon: Flame,
    title: "Sautage",
    text: "Les trous une fois forés servent de logement à l'explosif. Sur les sites de Khouribga par exemple, c'est l'Amonix qui est utilisé, un mélange composé à 94% de nitrate d'ammonium et à 6% de fuel. Une fois les charges en place, le tir est déclenché, fragmentant le terrain selon une granulométrie voulue. C'est une étape à haut risque, strictement encadrée, et dont la qualité conditionne directement l'efficacité de l'étape suivante : plus la fragmentation est homogène, plus le décapage qui suit sera facile.",
    images: ["/images/sautage.png", "/images/sautage2.png"],
  },
  {
    num: "1.4",
    icon: Mountain,
    title: "Décapage",
    text: "Le sautage a fragmenté les morts-terrains, c'est-à-dire les couches stériles qui recouvrent le phosphate. Il faut maintenant les retirer pour dégager la ressource. Trois approches coexistent sur le terrain.",
    methods: [
      {
        title: "Décapage par poussage",
        points: [
          "Utilisation de bulldozers ou de scrapers pour pousser le stérile latéralement.",
          "Adapté aux faibles épaisseurs de stérile et aux terrains plats.",
        ],
      },
      {
        title: "Décapage par cassement",
        points: [
          "Le stérile est déplacé d'un point à un autre du site directement par les draglines, sans transport sur de longues distances.",
          "Méthode privilégiée — la moins coûteuse et la moins risquée.",
        ],
      },
      {
        title: "Décapage par transport",
        points: [
          "Le stérile est chargé sur des camions pour être évacué ailleurs.",
          "Coûte plus cher, use davantage le parc matériel et expose à plus de risques — évité autant que possible.",
        ],
      },
    ],
    images: ["/images/decapage.png"],
  },
  {
    num: "1.5",
    icon: Pickaxe,
    title: "Défruitage",
    text: "Le stérile retiré, la couche phosphatée se retrouve enfin à nu. Des pelles-chargeuses viennent alors l'extraire : c'est le défruitage, littéralement l'action de récolter le fruit, par opposition au décapage qui ne fait que dégager le terrain. C'est à cette étape que le phosphate quitte réellement le sol pour devenir un produit qu'on va pouvoir traiter.",
    images: ["/images/defruitage.png"],
  },
  {
    num: "1.6",
    icon: Filter,
    title: "Criblage et épierrage",
    text: "Le phosphate qui sort de la mine n'est pas encore un produit propre : il contient des cailloux et des débris de tailles variées. Un crible sépare les fractions selon leur granulométrie, avec un seuil généralement fixé autour de 20 millimètres. Ce qui passe à travers le crible constitue le produit marchand ; ce qui ne passe pas, le refus, est écarté et mis en terril directement sur le site de la mine.",
    images: ["/images/criblage.png"],
  },
  {
    num: "1.7",
    icon: Route,
    title: "Transport interne",
    text: "Le phosphate criblé doit maintenant rejoindre les usines de traitement, et le mode de transport dépend du site. À Khouribga, un pipeline de 235 kilomètres achemine le phosphate sous forme de pâte liquide jusqu'à Jorf Lasfar. Ailleurs, c'est le train qui prend le relais, notamment vers Casablanca lorsque le phosphate brut est destiné à l'export sans transformation. À Boucraa, c'est un convoyeur à bande de 102 kilomètres, l'un des plus longs au monde, qui relie la mine au port de Laâyoune.",
    images: ["/images/transport.png"],
  },
  {
    num: "1.8",
    icon: Warehouse,
    title: "Mise en stock",
    text: "Avant d'être affecté à son usage final, qu'il s'agisse d'un traitement chimique local ou d'un export direct, le phosphate transite par des aires de stockage dédiées. Ces réserves tampons permettent de lisser les flux entre l'extraction, qui suit son propre rythme, et la transformation ou l'expédition, qui obéissent à d'autres contraintes.",
    images: [],
  },
  {
    num: "1.9",
    icon: TestTube,
    title: "Transformation chimique",
    text: "Dans les usines de Safi et de Jorf Lasfar, le phosphate stocké est lavé, calciné, puis transformé chimiquement. Le premier produit obtenu est l'acide phosphorique, un intermédiaire clé de toute la chaîne de valeur du groupe. À partir de cet acide, plusieurs engrais sont fabriqués : le DAP, le MAP, et surtout le TSP, le triple superphosphate, un produit haut de gamme dont la production progresse fortement ces dernières années. Cette montée en puissance des produits transformés, au détriment de la roche brute vendue telle quelle, traduit une stratégie assumée du groupe : capter davantage de valeur ajoutée à chaque étape plutôt que de se contenter d'exporter une matière première.",
    images: [],
  },
  {
    num: "1.10",
    icon: Ship,
    title: "Export",
    text: "Une fois transformé, ou parfois directement sous forme de roche brute, le phosphate quitte le Maroc par les ports de Casablanca, Safi, El Jadida, ou Laâyoune pour Boucraa. Les clients se trouvent sur les cinq continents, avec une demande particulièrement soutenue ces dernières années du côté de l'Asie, de l'Amérique latine et de l'Afrique. Cette étape dépasse le simple cadre commercial : le Maroc détenant environ 70% des réserves mondiales connues de phosphate et représentant près d'un tiers du marché mondial, chaque exportation participe directement à la sécurité alimentaire d'une bonne partie de la planète.",
    images: [],
  },
  {
    num: "1.11",
    icon: Wheat,
    title: "Usage final : l'agriculture",
    text: "Le voyage du phosphate ne s'arrête pas au port. Une fois chez le client, le produit suit l'un de deux chemins : soit il est épandu directement dans les champs sous forme d'engrais, apportant au sol le phosphore dont les plantes ont besoin pour croître — le phosphore étant, avec l'azote et le potassium, l'un des trois nutriments essentiels de toute culture — soit, si c'est de la roche brute ou de l'acide phosphorique qui a été exporté, il est retransformé localement pour produire des engrais adaptés aux besoins agronomiques de la région. Dans les deux cas, la boucle se referme : la roche extraite d'une mine marocaine finit par nourrir un sol, quelque part dans le monde, pour faire pousser la nourriture qui alimentera à son tour des populations entières.",
    images: ["/images/agriculture1.png", "/images/agriculture2.png"],
  },
];

const MACHINES = [
  { machine: "Sondeuse (ex. Bucyrus-Erie 45R)", role: "Fore les trous d'abattage dans le stérile", etape: "Foration" },
  { machine: "Dragline", role: "Excavatrice à câble — décape et déplace le stérile (cassement)", etape: "Décapage" },
  { machine: "Bulldozer / Scraper", role: "Pousse ou racle le stérile sur de courtes distances", etape: "Décapage" },
  { machine: "Pelle-chargeuse", role: "Extrait le phosphate mis à nu après décapage", etape: "Défruitage" },
  { machine: "Camions de transport", role: "Évacuent le stérile ou acheminent le phosphate", etape: "Décapage / Transport" },
];

const INDICATEURS = [
  { code: "RHn", nom: "Régime Horaire Nominal", desc: "Nombre total d'heures disponibles sur la période (ex : 24h/jour)" },
  { code: "HTP", nom: "Heures Travaillées Potentielles", desc: "Heures pendant lesquelles la machine est disponible et prête à fonctionner" },
  { code: "HM", nom: "Heures de Marche", desc: "Heures pendant lesquelles la machine a effectivement travaillé" },
  { code: "HNA / Arrêts", nom: "Heures Non Actives", desc: "Pannes, maintenance, attentes, ravitaillement..." },
];

const PANNELS = [
  {
    title: "Pannel",
    icon: MapPin,
    points: [
      "Zone géographique délimitée du gisement, exploitée de manière séquentielle.",
      "Chaque pannel fait l'objet d'un plan d'exploitation propre (foration, sautage, décapage).",
    ],
  },
  {
    title: "Échantillon",
    icon: FlaskConical,
    points: [
      "Dans chaque pannel, des carottes ou prélèvements sont réalisés pour analyser la qualité du phosphate.",
      "Les analyses portent notamment sur la teneur en P₂O₅ (pentoxyde de phosphore).",
    ],
  },
  {
    title: "Niveaux",
    icon: Layers,
    points: [
      "Chaque échantillon est analysé par couches géologiques successives (niveaux de profondeur).",
      "La teneur en phosphate varie selon le niveau — cette information guide la profondeur d'extraction.",
      "Exemple : niveau N1 = stérile / niveau N2 = transition / niveau N3 = couche phosphatée rentable.",
    ],
  },
];

export default function PhosphateOverview() {
  const embedUrl = getYouTubeEmbedUrl(VIDEO_URL);
  const [expanded, setExpanded] = useState(() => new Set());

  const toggleStep = (num) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num);
      else next.add(num);
      return next;
    });
  };

  return (
    <div className="space-y-6 mb-10">
      {/* Accroche + vidéo */}
      <Card padded={false} className="overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-2">
          <div className="p-8 flex flex-col justify-center bg-gradient-to-br from-brand-700 to-brand-900 text-white">
            <span className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-brand-200 mb-3">
              <Percent size={14} />
              Le saviez-vous ?
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold leading-snug">
              Le Maroc détient plus de <span className="text-brand-200">70%</span> des réserves mondiales de
              phosphate
            </h2>
            <p className="text-brand-100/80 text-sm mt-3">
              Une ressource stratégique dont l'extraction, la valorisation et l'export, pilotés par le Groupe OCP,
              participent directement à la sécurité alimentaire mondiale.
            </p>
          </div>
          <div className="relative bg-gray-900 aspect-video flex items-center justify-center">
            {embedUrl ? (
              <iframe
                className="w-full h-full"
                src={embedUrl}
                title="Vidéo de présentation"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <div className="text-center text-gray-400">
                <PlayCircle size={48} className="mx-auto mb-2 opacity-70" />
                <p className="text-sm">Vidéo d'introduction — lien à ajouter</p>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* 1. Processus d'extraction et de valorisation */}
      <Card>
        <CardHeader
          title="1. Le processus d'extraction et de valorisation du phosphate"
          subtitle="De la préparation du terrain jusqu'à l'engrais épandu dans les champs — clique sur une étape pour voir le détail"
        />

        <div className="space-y-3">
          {STEPS.map((step) => {
            const isOpen = expanded.has(step.num);
            return (
              <div key={step.num} className="border border-gray-100 rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleStep(step.num)}
                  className="w-full flex items-center gap-4 p-3.5 text-left hover:bg-gray-50 transition-colors"
                >
                  <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
                    <step.icon size={18} />
                  </div>
                  <h4 className="font-bold text-gray-800 flex-1">
                    {step.num} {step.title}
                  </h4>
                  <ChevronDown
                    size={18}
                    className={`text-gray-400 shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 sm:pl-[4.75rem] animate-fade-in">
                    <p className="text-sm text-gray-600">{step.text}</p>

                    {step.methods && (
                      <div className="grid sm:grid-cols-3 gap-3 mt-3">
                        {step.methods.map((m) => (
                          <div key={m.title} className="bg-gray-50 rounded-lg p-3 border border-gray-100">
                            <p className="text-sm font-bold text-gray-800 mb-1.5">{m.title}</p>
                            <ul className="text-xs text-gray-600 space-y-1 list-disc list-inside">
                              {m.points.map((p, i) => (
                                <li key={i}>{p}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    )}

                    {step.images && step.images.length > 0 ? (
                      step.images.length > 1 ? (
                        <div className="mt-3 grid sm:grid-cols-2 gap-3">
                          {step.images.map((src, i) => (
                            <img
                              key={src}
                              src={src}
                              alt={`${step.title} ${i + 1}`}
                              className="w-full rounded-lg border border-gray-200"
                            />
                          ))}
                        </div>
                      ) : (
                        <img
                          src={step.images[0]}
                          alt={step.title}
                          className="mt-3 w-full max-w-md mx-auto block rounded-lg border border-gray-200"
                        />
                      )
                    ) : (
                      <div className="mt-3 rounded-lg border border-dashed border-gray-300 bg-gray-50 h-24 flex items-center justify-center gap-2 text-xs text-gray-400">
                        <ImageIcon size={16} />
                        Photo à ajouter
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* 2. Machines et équipements */}
      <Card padded={false}>
        <div className="p-5 pb-4">
          <CardHeader title="2. Machines et équipements" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50/80 border-y border-gray-200">
              <tr>
                <th className="px-5 py-3 text-left font-semibold text-gray-500 text-xs uppercase tracking-wide">
                  Machine
                </th>
                <th className="px-5 py-3 text-left font-semibold text-gray-500 text-xs uppercase tracking-wide">
                  Rôle
                </th>
                <th className="px-5 py-3 text-left font-semibold text-gray-500 text-xs uppercase tracking-wide">
                  Étape concernée
                </th>
              </tr>
            </thead>
            <tbody>
              {MACHINES.map((m) => (
                <tr key={m.machine} className="border-b border-gray-100 last:border-0">
                  <td className="px-5 py-3 font-medium text-gray-800">{m.machine}</td>
                  <td className="px-5 py-3 text-gray-600">{m.role}</td>
                  <td className="px-5 py-3 text-gray-600">{m.etape}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* 3. Indicateurs horaires et rendement machine */}
      <Card>
        <CardHeader
          title="3. Indicateurs horaires et rendement machine"
          subtitle="Des indicateurs précis pour mesurer et optimiser l'utilisation des équipements"
        />

        <h4 className="font-bold text-gray-800 mb-2 text-sm">3.1 Définitions</h4>
        <div className="overflow-x-auto -mx-5 px-5 mb-6">
          <table className="w-full text-sm border border-gray-100 rounded-lg">
            <thead className="bg-gray-50/80">
              <tr>
                <th className="px-4 py-2.5 text-left font-semibold text-gray-500 text-xs uppercase tracking-wide">
                  Indicateur
                </th>
                <th className="px-4 py-2.5 text-left font-semibold text-gray-500 text-xs uppercase tracking-wide">
                  Signification
                </th>
                <th className="px-4 py-2.5 text-left font-semibold text-gray-500 text-xs uppercase tracking-wide">
                  Description
                </th>
              </tr>
            </thead>
            <tbody>
              {INDICATEURS.map((ind) => (
                <tr key={ind.code} className="border-t border-gray-100">
                  <td className="px-4 py-2.5 font-medium text-brand-700 whitespace-nowrap">{ind.code}</td>
                  <td className="px-4 py-2.5 text-gray-800">{ind.nom}</td>
                  <td className="px-4 py-2.5 text-gray-600">{ind.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h4 className="font-bold text-gray-800 mb-2 text-sm">3.2 Relation entre les indicateurs</h4>
        <div className="bg-gray-50 border border-gray-100 rounded-lg px-4 py-3 font-mono text-sm text-gray-800 mb-6 text-center">
          RHn = HTP + HNA
        </div>

        <h4 className="font-bold text-gray-800 mb-2 text-sm">3.3 Calcul du rendement</h4>
        <p className="text-sm text-gray-600 mb-3">
          Le rendement machine mesure l'efficacité réelle par rapport au potentiel disponible :
        </p>
        <div className="bg-gray-50 border border-gray-100 rounded-lg px-4 py-3 font-mono text-sm text-gray-800 mb-4 text-center">
          Rendement (%) = (HM / HTP) × 100
        </div>
        <div className="flex items-start gap-2 bg-brand-50 border border-brand-100 rounded-lg p-3 text-sm text-brand-800">
          <Gauge size={16} className="mt-0.5 shrink-0" />
          <p>
            Exemple : si une dragline enregistre 18h de marche sur 24h de travail potentiel, son rendement est de{" "}
            <strong>75 %</strong>. C'est cet indicateur que la maintenance prédictive cherche à améliorer en
            réduisant les arrêts non planifiés.
          </p>
        </div>
      </Card>

      {/* 4. Distribution en pannels et échantillons */}
      <Card>
        <CardHeader
          title="4. Distribution en pannels et échantillons"
          subtitle="Le gisement est découpé spatialement en pannels, analysés géologiquement avant exploitation"
        />
        <div className="grid sm:grid-cols-3 gap-4">
          {PANNELS.map((p) => (
            <div key={p.title} className="bg-gray-50 rounded-lg border border-gray-100 p-4">
              <div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center mb-2">
                <p.icon size={16} />
              </div>
              <h4 className="font-bold text-gray-800 text-sm mb-2">{p.title}</h4>
              <ul className="text-xs text-gray-600 space-y-1.5 list-disc list-inside">
                {p.points.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>

      {/* Note sites */}
      <p className="text-xs text-gray-400 text-center px-4">
        Sites miniers : Khouribga (site historique), Gantour — Benguerir et Youssoufia, Boucraa (provinces du Sud).
        Sites de transformation : Jorf Lasfar, Safi. Ports d'export : Casablanca, Safi, El Jadida, Laâyoune.
      </p>
    </div>
  );
}
