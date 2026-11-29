import os

# Se fija ANTES de importar la app: así el engine "real" de app/database.py
# también apunta a SQLite y los tests nunca dependen del .env ni de PostgreSQL.
os.environ["DATABASE_URL"] = "sqlite://"

from collections.abc import Iterator  # noqa: E402

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import Session, sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

from app import main  # noqa: E402
from app.database import Base, get_db  # noqa: E402


@pytest.fixture
def client(monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    """TestClient conectado a una base SQLite en memoria, nueva en cada test."""
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},  # TestClient usa otro hilo
        poolclass=StaticPool,  # una sola conexión: la base en memoria no se pierde
    )
    TestingSessionLocal = sessionmaker(
        bind=engine, autoflush=False, expire_on_commit=False
    )

    def override_get_db() -> Iterator[Session]:
        with TestingSessionLocal() as session:
            yield session

    # El arranque de la app (create_all) usa este engine en vez del real
    monkeypatch.setattr(main, "engine", engine)
    main.app.dependency_overrides[get_db] = override_get_db

    with TestClient(main.app) as test_client:  # ejecuta el arranque: crea las tablas
        yield test_client

    main.app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)
    engine.dispose()
