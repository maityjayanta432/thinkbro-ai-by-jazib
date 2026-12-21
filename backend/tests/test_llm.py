import os

os.environ.setdefault('DATABASE_URL', 'sqlite+pysqlite:///:memory:')
os.environ.setdefault('JWT_SECRET', 'test-only-secret-with-more-than-32-characters')
os.environ.setdefault('LLM_API_KEY', 'test-only')
os.environ.setdefault('LLM_BASE_URL', 'http://model.test/v1')

import httpx

from app import llm


def test_openai_compatible_request_and_reply(monkeypatch):
    seen = {}

    def model_server(request):
        seen['url'] = str(request.url)
        seen['auth'] = request.headers['Authorization']
        seen['body'] = request.content.decode()
        return httpx.Response(200, json={'choices': [{'message': {'content': 'Hello from Qwen'}}]})

    original_client = httpx.Client
    transport = httpx.MockTransport(model_server)
    monkeypatch.setattr(llm.httpx, 'Client', lambda timeout: original_client(transport=transport, timeout=timeout))
    answer = llm.generate_reply('qwen2.5:0.5b', 0.4, [{'role': 'user', 'content': 'Hello'}])
    assert answer == 'Hello from Qwen'
    assert seen['url'] == 'http://model.test/v1/chat/completions'
    assert seen['auth'] == 'Bearer test-only'
    assert 'qwen2.5:0.5b' in seen['body']
