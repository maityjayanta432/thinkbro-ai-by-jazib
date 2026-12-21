import os

os.environ['DATABASE_URL'] = 'sqlite+pysqlite:///:memory:'
os.environ['JWT_SECRET'] = 'test-only-secret-with-more-than-32-characters'
os.environ['LLM_API_KEY'] = 'test-only'
os.environ['LLM_BASE_URL'] = 'http://model.test/v1'

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app import main
from app.database import get_db
from app.models import Base, Message


@pytest.fixture
def client(monkeypatch):
    engine = create_engine('sqlite+pysqlite:///:memory:', connect_args={'check_same_thread': False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)

    def test_db():
        with Session(engine) as session:
            yield session

    calls = []

    def fake_reply(model, temperature, messages):
        calls.append((model, temperature, list(messages)))
        return f'Reply {len(calls)}'

    main.app.dependency_overrides[get_db] = test_db
    monkeypatch.setattr(main, 'generate_reply', fake_reply)
    with TestClient(main.app) as test_client:
        yield test_client, engine, calls
    main.app.dependency_overrides.clear()
    engine.dispose()


def signup(client, email):
    result = client.post('/auth/signup', json={'email': email, 'password': 'correct horse battery'})
    assert result.status_code == 201, result.text
    return {'Authorization': f"Bearer {result.json()['access_token']}"}


def test_bots_and_messages_are_isolated_by_user(client):
    api, engine, calls = client
    alice = signup(api, 'alice@example.com')
    bob = signup(api, 'bob@example.com')
    alice_bot = api.post('/bots', headers=alice, json={'name': 'Alice bot', 'system_prompt': 'Help Alice.', 'model': 'qwen2.5:0.5b'}).json()
    bob_bot = api.post('/bots', headers=bob, json={'name': 'Bob bot', 'system_prompt': 'Help Bob.'}).json()
    assert [item['id'] for item in api.get('/bots', headers=alice).json()] == [alice_bot['id']]
    assert [item['id'] for item in api.get('/bots', headers=bob).json()] == [bob_bot['id']]
    assert api.patch(f"/bots/{alice_bot['id']}", headers=bob, json={'name': 'stolen'}).status_code == 404
    assert api.post(f"/bots/{alice_bot['id']}/chat", headers=bob, json={'content': 'read secrets'}).status_code == 404
    assert calls == []

    first = api.post(f"/bots/{alice_bot['id']}/chat", headers=alice, json={'content': 'hello'})
    second = api.post(f"/bots/{alice_bot['id']}/chat", headers=alice, json={'content': 'and then?'})
    assert first.status_code == second.status_code == 200
    assert first.json()['reply'] == 'Reply 1'
    assert calls[0][2] == [{'role': 'system', 'content': 'Help Alice.'}, {'role': 'user', 'content': 'hello'}]
    assert calls[1][2][-3:] == [
        {'role': 'user', 'content': 'hello'},
        {'role': 'assistant', 'content': 'Reply 1'},
        {'role': 'user', 'content': 'and then?'},
    ]
    with Session(engine) as db:
        assert db.scalar(select(func.count()).select_from(Message)) == 4


def test_auth_validation_and_failed_model_do_not_write_messages(client, monkeypatch):
    api, engine, _ = client
    alice = signup(api, 'alice@example.com')
    assert api.post('/auth/signup', json={'email': 'ALICE@example.com', 'password': 'correct horse battery'}).status_code == 409
    logged_in = api.post('/auth/login', json={'email': 'ALICE@example.com', 'password': 'correct horse battery'})
    assert logged_in.status_code == 200
    assert api.get('/bots', headers={'Authorization': f"Bearer {logged_in.json()['access_token']}"}).status_code == 200
    assert api.post('/auth/login', json={'email': 'alice@example.com', 'password': 'wrong password'}).status_code == 401
    assert api.get('/bots').status_code == 401
    assert api.get('/bots', headers={'Authorization': 'Bearer invalid'}).status_code == 401
    assert api.post('/bots', headers=alice, json={'name': 'bad', 'user_id': 'anything'}).status_code == 422
    created = api.post('/bots', headers=alice, json={'name': 'Owned'}).json()
    assert api.patch(f"/bots/{created['id']}", headers=alice, json={'model': None}).status_code == 422
    assert api.post(f"/bots/{created['id']}/chat", headers=alice, json={'content': '   '}).status_code == 422

    def fail(*_args):
        raise main.ModelUnavailable()

    monkeypatch.setattr(main, 'generate_reply', fail)
    assert api.post(f"/bots/{created['id']}/chat", headers=alice, json={'content': 'hello'}).status_code == 502
    with Session(engine) as db:
        assert db.scalar(select(func.count()).select_from(Message)) == 0
