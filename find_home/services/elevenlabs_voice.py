import os
from io import BytesIO

from elevenlabs.client import ElevenLabs


DEFAULT_BILLY_VOICE_ID = os.getenv(
    "BILLY_ELEVENLABS_VOICE_ID",
    "JBFqnCBsd6RMkjVDRZzb",
)

DEFAULT_BILLY_VOICE_MODEL = os.getenv(
    "BILLY_ELEVENLABS_MODEL",
    "eleven_flash_v2_5",
)


class BillyVoiceUnavailable(Exception):
    """
    Raised when Billy's ElevenLabs voice service cannot generate speech.
    """

    pass


def is_billy_voice_configured() -> bool:
    """
    Return True when the ElevenLabs API key is available.
    """

    return bool(
        os.getenv("ELEVENLABS_API_KEY")
    )


def generate_billy_speech(
    text: str,
) -> BytesIO:
    """
    Convert Billy's text into MP3 speech using ElevenLabs.

    The returned audio remains in memory so Django can send it directly
    to the browser without creating temporary audio files.
    """

    clean_text = text.strip()

    if not clean_text:
        raise ValueError(
            "Billy voice text cannot be empty."
        )

    api_key = os.getenv(
        "ELEVENLABS_API_KEY"
    )

    if not api_key:
        raise BillyVoiceUnavailable(
            "ELEVENLABS_API_KEY is not configured."
        )

    client = ElevenLabs(
        api_key=api_key,
    )

    try:
        audio = client.text_to_speech.convert(
            voice_id=DEFAULT_BILLY_VOICE_ID,
            model_id=DEFAULT_BILLY_VOICE_MODEL,
            output_format="mp3_44100_128",
            text=clean_text,
        )

        audio_buffer = BytesIO()

        for chunk in audio:
            if chunk:
                audio_buffer.write(chunk)

        audio_buffer.seek(0)

        return audio_buffer

    except Exception as error:
        raise BillyVoiceUnavailable(
            f"Billy voice generation failed: {error}"
        ) from error
