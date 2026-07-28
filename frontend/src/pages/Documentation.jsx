import PhosphateOverview from "../components/PhosphateOverview";
import PageHeader from "../components/ui/PageHeader";

export default function Documentation() {
  return (
    <div>
      <PageHeader title="Documentation" subtitle="Processus d'extraction du phosphate" />

      <PhosphateOverview />
    </div>
  );
}
