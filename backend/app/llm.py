import httpx

from .config import get_settings


class ModelUnavailable(Exception):
    pass


def generate_reply(model: str, temperature: float, messages: list[dict[str, str]]) -> str:
    settings = get_settings()
    try:
        with httpx.Client(timeout=60) as client:
            response = client.post(
                f'{settings.llm_base_url.rstrip("/")}/chat/completions',
                headers={'Authorization': f'Bearer {settings.llm_api_key}'},
                json={'model': model, 'temperature': temperature, 'messages': messages, 'stream': False},
            )
            response.raise_for_status()
            reply = response.json()['choices'][0]['message']['content']
            if not isinstance(reply, str) or not reply.strip():
                raise ValueError('Empty model reply')
            return reply.strip()
    except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError) as exc:
        raise ModelUnavailable('The model server is unavailable or returned an invalid reply') from exc
