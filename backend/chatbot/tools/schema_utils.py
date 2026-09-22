"""Convertit un schéma JSON Pydantic (model_json_schema) en schéma compatible
avec l'API Gemini (parameters_json_schema), qui n'accepte pas certaines
constructions JSON Schema standard : $ref/$defs, anyOf pour Optional[...],
title, default. On aplatit tout ça en un schéma "object" simple — largement
suffisant vu que tous nos outils n'ont que des paramètres scalaires/enum."""
from typing import Type
from pydantic import BaseModel


def _clean_node(node: dict, defs: dict) -> dict:
    if "$ref" in node:
        ref_name = node["$ref"].split("/")[-1]
        node = {**defs.get(ref_name, {}), **{k: v for k, v in node.items() if k != "$ref"}}

    if "anyOf" in node:
        # Optional[X] -> anyOf: [{type: X}, {type: null}] ; on ne garde que la branche non-null
        branches = [b for b in node["anyOf"] if b.get("type") != "null"]
        merged = dict(branches[0]) if branches else {"type": "string"}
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


def pydantic_to_gemini_schema(model: Type[BaseModel]) -> dict:
    raw = model.model_json_schema()
    defs = raw.get("$defs", {})
    schema = _clean_node(raw, defs)
    schema.setdefault("type", "object")
    schema.setdefault("properties", {})
    return schema
