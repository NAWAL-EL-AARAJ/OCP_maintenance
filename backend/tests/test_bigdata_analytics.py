"""Route /api/analytics/bigdata/summary : lecture de la couche Gold dans MinIO (simulé)."""
import io
import json

import pytest
from botocore.exceptions import ClientError, EndpointConnectionError

from services import bigdata_analytics_service

SUMMARY = {
    "generated_at": "2026-09-29T00:35:11+00:00",
    "total_predictions": 10,
    "repartition_etats": {"Bon état": 8, "Surveillance": 1, "Critique": 1},
    "total_transitions_critique": 1,
    "machine_plus_a_risque": {"machine_id": None, "score_risque": 0.07},
    "machine_stats": [],
}
URL = "/api/analytics/bigdata/summary"


class FauxS3:
    def __init__(self, contenu=None, erreur=None):
        self.contenu, self.erreur, self.appels = contenu, erreur, []

    def get_object(self, Bucket, Key):
        self.appels.append((Bucket, Key))
        if self.erreur:
            raise self.erreur
        return {"Body": io.BytesIO(self.contenu.encode("utf-8"))}


@pytest.fixture()
def s3(monkeypatch):
    def _installer(**kwargs):
        faux = FauxS3(**kwargs)
        monkeypatch.setattr(bigdata_analytics_service, "get_s3_client", lambda: faux)
        return faux
    return _installer


def test_summary_enrichi_avec_les_noms_de_machines(app_client, auth_headers, admin_user, sample_machine, s3):
    contenu = dict(SUMMARY)
    contenu["machine_plus_a_risque"] = {"machine_id": sample_machine.id, "score_risque": 0.07}
    contenu["machine_stats"] = [
        {"machine_id": sample_machine.id, "nb_predictions": 10},
        {"machine_id": 9999, "nb_predictions": 3},  # machine supprimée de MySQL
    ]
    faux = s3(contenu=json.dumps(contenu))

    r = app_client.get(URL, headers=auth_headers(admin_user))

    assert r.status_code == 200
    body = r.json()
    assert body["available"] is True
    assert body["total_predictions"] == 10
    assert body["machine_plus_a_risque"]["machine_nom"] == "Dragline Test"
    assert [m["machine_nom"] for m in body["machine_stats"]] == ["Dragline Test", None]
    assert faux.appels == [("gold", "summary/summary.json")]


def test_summary_absent(app_client, auth_headers, admin_user, s3):
    s3(erreur=ClientError({"Error": {"Code": "NoSuchKey"}}, "GetObject"))
    body = app_client.get(URL, headers=auth_headers(admin_user)).json()
    assert body["available"] is False
    assert "spark-batch" in body["message"]


def test_minio_injoignable(app_client, auth_headers, admin_user, s3):
    s3(erreur=EndpointConnectionError(endpoint_url="http://minio:9000"))
    body = app_client.get(URL, headers=auth_headers(admin_user)).json()
    assert body == {"available": False, "message": body["message"]}
    assert "injoignable" in body["message"]


def test_json_invalide(app_client, auth_headers, admin_user, s3):
    s3(contenu="{pas du json")
    body = app_client.get(URL, headers=auth_headers(admin_user)).json()
    assert body["available"] is False


def test_reserve_aux_admins(app_client, auth_headers, maintenance_user, s3):
    s3(contenu=json.dumps(SUMMARY))
    assert app_client.get(URL, headers=auth_headers(maintenance_user)).status_code == 403
    assert app_client.get(URL).status_code in (401, 403)
