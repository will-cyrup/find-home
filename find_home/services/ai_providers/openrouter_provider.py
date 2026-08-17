import os
from typing import Any

from openai import OpenAI

from .base import AIProvider


class OpenRouterProvider(AIProvider):

    name = "openrouter"

    def __init__(self) -> None:

        self.api_key = os.getenv("OPENROUTER_API_KEY")

        self.model = os.getenv(
            "BILLY_OPENROUTER_MODEL",
            "openrouter/free",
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
                "OpenRouter provider is not configured."
            )

        client = OpenAI(
            api_key=self.api_key,
            base_url="https://openrouter.ai/api/v1",
        )

        response = client.chat.completions.create(
            model=self.model,
            messages=[
                {
                    "role": "system",
                    "content": system_prompt,
                },
                {
                    "role": "user",
                    "content": user_prompt,
                },
            ],
        )

        content = response.choices[0].message.content

        if not content:

            raise RuntimeError(
                "OpenRouter returned an empty response."
            )

        return {
            "provider": self.name,
            "model": self.model,
            "text": content,
        }