"""Régression : certains modèles (ex. openai/gpt-oss-20b via Groq) envoient
explicitement `null` pour un paramètre Optional non renseigné plutôt que de
l'omettre. Le schéma généré doit donc accepter null, sinon Groq rejette
l'appel avec 'expected string, but got null' (bug observé en conditions
réelles sur list_machines lors des questions de démo)."""
from typing import Optional
from pydantic import BaseModel, Field

from chatbot.tools.schema_utils import pydantic_to_openai_schema
from chatbot.tools.read_tools import ListMachinesParams, MachineIdParams
from chatbot.tools.doc_tools import SearchDocumentationParams


def _accepts_type(prop_schema: dict, type_name: str) -> bool:
    t = prop_schema.get("type")
    return t == type_name or (isinstance(t, list) and type_name in t)


def test_optional_field_schema_accepts_null():
    schema = pydantic_to_openai_schema(ListMachinesParams)
    assert _accepts_type(schema["properties"]["type"], "string")
    assert _accepts_type(schema["properties"]["type"], "null")


def test_optional_enum_field_schema_accepts_null_and_keeps_enum():
    """Régression réelle : openai/gpt-oss-20b (via Groq) envoie `status: null` pour un
    paramètre optionnel non renseigné. Un type nullable ne suffit pas — l'enum lui-même
    doit inclure None, sinon Groq valide strictement contre la liste et rejette l'appel
    avec 'value must be one of Bon état/Surveillance/Critique' malgré le type nullable."""
    schema = pydantic_to_openai_schema(ListMachinesParams)
    status_schema = schema["properties"]["status"]
    assert _accepts_type(status_schema, "null")
    assert status_schema["enum"] == ["Bon état", "Surveillance", "Critique", None]


def test_required_field_schema_does_not_allow_null():
    schema = pydantic_to_openai_schema(MachineIdParams)
    assert schema["properties"]["machine_id"]["type"] == "integer"
    assert schema["required"] == ["machine_id"]


def test_search_documentation_optional_int_accepts_null():
    """Même risque que list_machines/status : top_k est Optional[int] avec une valeur
    par défaut, et le modèle peut envoyer top_k: null plutôt que de l'omettre."""
    schema = pydantic_to_openai_schema(SearchDocumentationParams)
    assert _accepts_type(schema["properties"]["top_k"], "integer")
    assert _accepts_type(schema["properties"]["top_k"], "null")
    assert schema["properties"]["query"]["type"] == "string"
    assert schema["required"] == ["query"]


def test_schema_has_no_dollar_ref_or_defs():
    """Gemini et Groq rejettent tous deux $ref/$defs non résolus dans les schémas d'outils."""
    class Nested(BaseModel):
        x: int

    class WithNested(BaseModel):
        machine_id: int
        detail: Optional[Nested] = Field(None)

    schema = pydantic_to_openai_schema(WithNested)
    raw = str(schema)
    assert "$ref" not in raw
    assert "$defs" not in raw
