"""Convertit un schéma JSON Pydantic (model_json_schema) en schéma "function calling"
compatible avec les APIs type OpenAI (Groq, etc.) : pas de $ref/$defs, anyOf pour
Optional[...] aplati, sans title/default. On aplatit tout ça en un schéma "object"
simple — largement suffisant vu que tous nos outils n'ont que des paramètres
scalaires/enum. Le même schéma nettoyé convient aussi à Gemini si besoin un jour."""
from typing import Type
from pydantic import BaseModel


def _clean_node(node: dict, defs: dict) -> dict:
    if "$ref" in node:
        ref_name = node["$ref"].split("/")[-1]
        node = {**defs.get(ref_name, {}), **{k: v for k, v in node.items() if k != "$ref"}}

    if "anyOf" in node:
        # Optional[X] -> anyOf: [{type: X}, {type: null}]. On aplatit vers le schéma
        # de X, MAIS en gardant "null" comme type valide : certains modèles (ex.
        # openai/gpt-oss-20b via Groq) envoient explicitement `null` pour un paramètre
        # optionnel non renseigné plutôt que de l'omettre, et Groq valide strictement
        # le type contre le schéma — un simple "type": "string" rejette alors l'appel
        # avec "expected string, but got null".
        has_null = any(b.get("type") == "null" for b in node["anyOf"])
        branches = [b for b in node["anyOf"] if b.get("type") != "null"]
        # Repasser la branche choisie par _clean_node : elle peut elle-même être un
        # $ref (Optional[UnAutreModel]) qui doit être résolu, pas juste copié tel quel.
        merged = _clean_node(branches[0], defs) if branches else {"type": "string"}
        if has_null and "type" in merged:
            merged["type"] = [merged["type"], "null"] if isinstance(merged["type"], str) else merged["type"]
        if has_null and "enum" in merged and None not in merged["enum"]:
            # Un enum est une liste blanche stricte : autoriser "null" au niveau du type
            # ne suffit pas, il faut aussi None explicitement dans la liste, sinon un
            # modèle qui envoie `null` pour un paramètre enum optionnel se fait rejeter
            # par la validation stricte de Groq ("value must be one of ...").
            merged["enum"] = [*merged["enum"], None]
        node = {**{k: v for k, v in node.items() if k != "anyOf"}, **merged}

    cleaned = {}
    for key, value in node.items():
        if key in ("title", "default", "$defs"):
            continue
        if key == "properties" and isinstance(value, dict):
            cleaned[key] = {k: _clean_node(v, defs) for k, v in value.items()}
        elif key == "items" and isinstance(value, dict):
            cleaned[key] = _clean_node(value, defs)
        else:
            cleaned[key] = value
    return cleaned


def pydantic_to_openai_schema(model: Type[BaseModel]) -> dict:
    raw = model.model_json_schema()
    defs = raw.get("$defs", {})
    schema = _clean_node(raw, defs)
    schema.setdefault("type", "object")
    schema.setdefault("properties", {})
    return schema
