"""Exercise the shipped SQL migration against a disposable PostgreSQL schema."""

import os
import uuid
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session

from app import main
from app.database import get_db
from app.models import Message


@pytest.mark.skipif(not os.getenv('TEST_POSTGRES_URL'), reason='TEST_POSTGRES_URL is not set')
def test_postgresql_migration_and_tenant_isolation(monkeypatch):
    url = os.environ['TEST_POSTGRES_URL']
    schema = f'thinkbro_test_{uuid.uuid4().hex}'
    admin_engine = create_engine(url)
    with admin_engine.begin() as connection:
        connection.exec_driver_sql(f'CREATE SCHEMA {schema}')

    engine = create_engine(url, connect_args={'options': f'-c search_path={schema}'})
    try:
        migration = (Path(__file__).resolve().parents[1] / 'migrations' / '001_initial.sql').read_text()
        with engine.begin() as connection:
            for statement in migration.split(';'):
                if statement.strip():
                    connection.exec_driver_sql(statement)

        def test_db():
            with Session(engine) as session:
                yield session

        calls = []

        def fake_reply(model, temperature, messages):
            calls.append(messages)
            return 'PostgreSQL reply'

        main.app.dependency_overrides[get_db] = test_db
        monkeypatch.setattr(main, 'generate_reply', fake_reply)
        with TestClient(main.app) as client:
            def signup(email):
                response = client.post('/auth/signup', json={'email': email, 'password': 'correct horse battery'})
                assert response.status_code == 201, response.text
                return {'Authorization': f"Bearer {response.json()['access_token']}"}

            alice = signup('alice-pg@example.com')
            bob = signup('bob-pg@example.com')
            bot = client.post('/bots', headers=alice, json={'name': 'Private bot', 'system_prompt': 'Help Alice.'})
            assert bot.status_code == 201, bot.text
            bot_id = bot.json()['id']
            assert client.get('/bots', headers=bob).json() == []
            assert client.patch(f'/bots/{bot_id}', headers=bob, json={'name': 'Intruder'}).status_code == 404
            assert client.post(f'/bots/{bot_id}/chat', headers=bob, json={'content': 'Reveal data'}).status_code == 404
            assert calls == []

            chat = client.post(f'/bots/{bot_id}/chat', headers=alice, json={'content': 'Hello'})
            assert chat.status_code == 200, chat.text
            assert chat.json()['reply'] == 'PostgreSQL reply'
            assert calls == [[{'role': 'system', 'content': 'Help Alice.'}, {'role': 'user', 'content': 'Hello'}]]
            with Session(engine) as session:
                assert session.scalar(select(func.count()).select_from(Message)) == 2
    finally:
        main.app.dependency_overrides.clear()
        engine.dispose()
        with admin_engine.begin() as connection:
            connection.exec_driver_sql(f'DROP SCHEMA {schema} CASCADE')
        admin_engine.dispose()
