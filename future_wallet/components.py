from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Iterable, List, Set

from .models import Environment, WalletState


@dataclass
class Component(ABC):
    """
    Base class for all engine components.

    Each component:
    - Declares a unique name.
    - Optionally declares dependencies on other components by name.
    - Receives the current WalletState and Environment for a day.
    - Returns an updated WalletState (immutable-style updates preferred).
    """

    name: str
    depends_on: Set[str] = field(default_factory=set)

    @abstractmethod
    def update(self, state: WalletState, env: Environment) -> WalletState:
        """
        Apply this component's logic for a single day.

        Implementations should treat `state` as immutable and return a new
        WalletState instance, but for performance we allow in-place mutation
        as long as components respect the DAG ordering.
        """


class ComponentSequence(Component):
    """
    A simple composite that runs multiple components in sequence.

    Useful for grouping related behaviors without adding new graph nodes.
    """

    components: List[Component]

    def __init__(self, name: str, components: Iterable[Component]):
        super().__init__(name=name, depends_on=set())
        self.components = list(components)

    def update(self, state: WalletState, env: Environment) -> WalletState:
        current = state
        for comp in self.components:
            current = comp.update(current, env)
        return current

