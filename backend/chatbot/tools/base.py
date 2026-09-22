from dataclasses import dataclass, field
from typing import Callable, Type, Optional
from pydantic import BaseModel


@dataclass
class Tool:
    name: str
    description: str
    params_model: Type[BaseModel]
    allowed_roles: list[str]
    # handler(db, current_user, params) -> dict JSON-sérialisable
    handler: Callable
    requires_confirmation: bool = False  # utilisé en Phase 3 pour les outils d'écriture


TOOL_REGISTRY: dict[str, Tool] = {}


def register_tool(
    name: str,
    description: str,
    params_model: Type[BaseModel],
    allowed_roles: list[str],
    requires_confirmation: bool = False,
):
    def decorator(fn: Callable):
        if name in TOOL_REGISTRY:
            raise ValueError(f"Outil déjà enregistré : {name}")
        TOOL_REGISTRY[name] = Tool(
            name=name,
            description=description,
            params_model=params_model,
            allowed_roles=allowed_roles,
            handler=fn,
            requires_confirmation=requires_confirmation,
        )
        return fn
    return decorator


def tools_for_role(role: str) -> list[Tool]:
    return [t for t in TOOL_REGISTRY.values() if role in t.allowed_roles]


def get_tool(name: str) -> Optional[Tool]:
    return TOOL_REGISTRY.get(name)
