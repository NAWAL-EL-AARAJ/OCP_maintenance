from sqlalchemy.orm import Session
from models.machine import Machine
from models.prediction import Prediction
from models.user import User
from models.report import Report


def get_statistics(db: Session):
    # --- Répartition par site ---
    sites = [row[0] for row in db.query(Machine.site).distinct().all()]
    par_site = []
    for site in sites:
        machine_ids = [m.id for m in db.query(Machine.id).filter(Machine.site == site).all()]
        total_predictions = 0
        total_critique = 0
        if machine_ids:
            total_predictions = db.query(Prediction).filter(Prediction.machine_id.in_(machine_ids)).count()
            total_critique = db.query(Prediction).filter(
                Prediction.machine_id.in_(machine_ids), Prediction.etat == "Critique"
            ).count()
        par_site.append({
            "site": site,
            "total_machines": len(machine_ids),
            "total_predictions": total_predictions,
            "taux_critique": round((total_critique / total_predictions * 100), 1) if total_predictions else 0.0,
        })
    par_site.sort(key=lambda x: x["total_machines"], reverse=True)

    # --- Répartition par type de machine ---
    types = [row[0] for row in db.query(Machine.type).distinct().all()]
    par_type = [
        {"type": t, "total_machines": db.query(Machine).filter(Machine.type == t).count()}
        for t in types
    ]
    par_type.sort(key=lambda x: x["total_machines"], reverse=True)

    # --- Activité des utilisateurs ---
    users = db.query(User).all()
    activite_utilisateurs = []
    for u in users:
        total_predictions = db.query(Prediction).filter(Prediction.user_id == u.id).count()
        total_reports = (
            db.query(Report)
            .join(Prediction, Report.prediction_id == Prediction.id)
            .filter(Prediction.user_id == u.id)
            .count()
        )
        activite_utilisateurs.append({
            "nom": u.nom,
            "total_predictions": total_predictions,
            "total_reports": total_reports,
        })
    activite_utilisateurs.sort(key=lambda x: x["total_predictions"], reverse=True)

    # --- Machines les plus à risque (probabilité moyenne la plus élevée) ---
    machines_a_risque = []
    for m in db.query(Machine).all():
        preds = db.query(Prediction).filter(Prediction.machine_id == m.id).all()
        if not preds:
            continue
        avg_proba = sum(p.probabilite for p in preds) / len(preds)
        machines_a_risque.append({
            "nom": m.nom,
            "numero": m.numero,
            "site": m.site,
            "etat": m.etat.value if hasattr(m.etat, "value") else m.etat,
            "probabilite_moyenne": round(avg_proba, 2),
            "total_predictions": len(preds),
        })
    machines_a_risque.sort(key=lambda x: x["probabilite_moyenne"], reverse=True)
    machines_a_risque = machines_a_risque[:5]

    return {
        "par_site": par_site,
        "par_type": par_type,
        "activite_utilisateurs": activite_utilisateurs,
        "machines_a_risque": machines_a_risque,
    }
