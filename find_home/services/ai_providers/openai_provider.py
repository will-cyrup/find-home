import os
from typing import Any

from openai import OpenAI

from .base import AIProvider


class OpenAIProvider(AIProvider):

    name = "openai"

    def __init__(self) -> None:

        self.api_key = os.getenv("OPENAI_API_KEY")

        self.model = os.getenv(
            "BILLY_OPENAI_MODEL",
            "gpt-5-mini",
        )

    def is_configured(self) -> bool:

        return bool(self.api_key)

    def generate(
        self,
        *,
        system_prompt: str,
        user_prompt: str,
    ) -> dict[str, Any]:

        if not self.is_configured():

            raise RuntimeError(
                "OpenAI provider is not configured."
            )

        client = OpenAI(
            api_key=self.api_key,
        )

        response = client.responses.create(
            model=self.model,
            instructions=system_prompt,
            input=user_prompt,
        )

        return {
            "provider": self.name,
            "model": self.model,
            "text": response.output_text,
        }