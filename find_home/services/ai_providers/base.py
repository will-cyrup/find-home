from abc import ABC, abstractmethod
from typing import Any


class AIProvider(ABC):
    """
    Base interface for external AI providers used by Billy.

    Billy should depend on this interface rather than directly
    depending on OpenAI, OpenRouter, or any future provider.
    """

    name: str = "unknown"

    @abstractmethod
    def is_configured(self) -> bool:
        """
        Return True when this provider has the configuration
        required to make an API request.
        """
        raise NotImplementedError

    @abstractmethod
    def generate(
        self,
        *,
        system_prompt: str,
        user_prompt: str,
    ) -> dict[str, Any]:
        """
        Generate structured Billy guidance.

        Providers must return the same normalized dictionary
        regardless of the external model being used.
        """
        raise NotImplementedError