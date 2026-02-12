from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict, Iterable, List

import networkx as nx
import numpy as np

from .components import Component
from .models import Environment, SimulationConfig, WalletState


@dataclass
class SimulationResult:
    """Container for the full trajectory of a simulation run."""

    config: SimulationConfig
    states: List[WalletState]


@dataclass
class SimulationEngine:
    """
    Core engine that:
    - Manages the component DAG.
    - Resolves execution order.
    - Runs daily updates over a horizon.
    """

    config: SimulationConfig
    components: Dict[str, Component] = field(default_factory=dict)

    def __post_init__(self) -> None:
        # Single RNG source for deterministic behavior.
        self.rng = np.random.default_rng(self.config.random_seed)

    def add_component(self, component: Component) -> None:
        if component.name in self.components:
            raise ValueError(f"Component with name '{component.name}' already exists.")
        self.components[component.name] = component

    def _build_graph(self) -> nx.DiGraph:
        g = nx.DiGraph()
        for name, comp in self.components.items():
            g.add_node(name, component=comp)
        for name, comp in self.components.items():
            for dep in comp.depends_on:
                if dep not in self.components:
                    raise ValueError(f"Component '{name}' depends on unknown '{dep}'.")
                g.add_edge(dep, name)
        if not nx.is_directed_acyclic_graph(g):
            raise ValueError("Component graph must be a DAG (no cycles allowed).")
        return g

    def _execution_order(self) -> List[Component]:
        g = self._build_graph()
        ordered_names = list(nx.topological_sort(g))
        return [self.components[name] for name in ordered_names]

    def run(
        self,
        initial_state: WalletState,
        environments: Iterable[Environment],
    ) -> SimulationResult:
        """
        Run the simulation over the provided sequence of daily environments.

        The length of `environments` should match `config.num_days`.
        """
        order = self._execution_order()
        states: List[WalletState] = []
        current_state = initial_state

        for env in environments:
            # Apply each component in DAG order.
            for component in order:
                current_state = component.update(current_state, env)
            states.append(current_state)

        return SimulationResult(config=self.config, states=states)

