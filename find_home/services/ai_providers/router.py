from typing import Any

from .base import AIProvider
from .openai_provider import OpenAIProvider
from .openrouter_provider import OpenRouterProvider


class AIProviderRouter:
    """
    Routes Billy AI requests through the configured external
    AI providers.

    Provider failures must never break the Find Home teacher
    experience. Billy's deterministic fallback is handled by
    the Billy AI service after all external providers fail.
    """

    def __init__(self) -> None:

        self.providers: list[AIProvider] = [
            OpenAIProvider(),
            OpenRouterProvider(),
        ]

    def configured_providers(
        self,
    ) -> list[AIProvider]:

        return [
            provider
            for provider in self.providers
            if provider.is_configured()
        ]

    def generate(
        self,
        *,
        system_prompt: str,
        user_prompt: str,
    ) -> dict[str, Any]:

        providers = self.configured_providers()

        if not providers:

            raise RuntimeError(
                "No external Billy AI providers are configured."
            )

        errors: list[str] = []

        for provider in providers:

            try:

                result = provider.generate(
                    system_prompt=system_prompt,
                    user_prompt=user_prompt,
                )

                return result

            except Exception as error:

                errors.append(
                    f"{provider.name}: {error}"
                )

                print(
                    f"Billy AI provider "
                    f"{provider.name} unavailable: {error}"
                )

        raise RuntimeError(
            "All external Billy AI providers failed. "
            + " | ".join(errors)
        )