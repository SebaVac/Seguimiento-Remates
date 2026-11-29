from fastapi.testclient import TestClient

DATOS = {
    "titulo": "Casa en Ñuñoa",
    "tipo": "propiedad",
    "precio": 185_000_000,
    "comuna": "Ñuñoa",
    "fecha_remate": "2026-12-15",
}


def test_crear_y_obtener_por_id(client: TestClient):
    respuesta = client.post("/publicaciones", json=DATOS)

    assert respuesta.status_code == 201
    creada = respuesta.json()
    assert creada == {**DATOS, "id": creada["id"], "estado": "proximo"}

    respuesta = client.get(f"/publicaciones/{creada['id']}")

    assert respuesta.status_code == 200
    assert respuesta.json() == creada


def test_precio_negativo_devuelve_422_y_no_guarda(client: TestClient):
    respuesta = client.post("/publicaciones", json={**DATOS, "precio": -5})

    assert respuesta.status_code == 422
    assert client.get("/publicaciones").json() == []


def test_id_inexistente_devuelve_404(client: TestClient):
    respuesta = client.get("/publicaciones/999")

    assert respuesta.status_code == 404


def test_put_reemplaza_los_datos(client: TestClient):
    creada = client.post("/publicaciones", json=DATOS).json()
    nuevos = {
        "titulo": "Toyota Yaris 2019",
        "tipo": "auto",
        "precio": 7_500_000,
        "comuna": "Maipú",
        "estado": "realizado",
        "fecha_remate": "2027-01-20",
    }

    respuesta = client.put(f"/publicaciones/{creada['id']}", json=nuevos)

    assert respuesta.status_code == 200
    assert respuesta.json() == {**nuevos, "id": creada["id"]}
    assert client.get(f"/publicaciones/{creada['id']}").json() == {
        **nuevos,
        "id": creada["id"],
    }


def test_listar_combina_filtros(client: TestClient):
    def crear(titulo, tipo, comuna, precio):
        datos = {**DATOS, "titulo": titulo, "tipo": tipo, "comuna": comuna, "precio": precio}
        return client.post("/publicaciones", json=datos).json()["id"]

    dentro_1 = crear("Depto Las Condes", "propiedad", "Las Condes", 90_000_000)
    dentro_2 = crear("Casa Condes", "propiedad", "LAS CONDES", 120_000_000)
    crear("Auto Las Condes", "auto", "Las Condes", 100_000_000)  # tipo distinto
    crear("Casa Providencia", "propiedad", "Providencia", 100_000_000)  # otra comuna
    crear("Casa barata", "propiedad", "Las Condes", 50_000_000)  # bajo el mínimo
    crear("Casa cara", "propiedad", "Las Condes", 200_000_000)  # sobre el máximo

    respuesta = client.get(
        "/publicaciones",
        params={
            "tipo": "propiedad",
            "comuna": "condes",  # parcial y sin distinguir mayúsculas
            "precio_min": 90_000_000,  # inclusivo
            "precio_max": 120_000_000,  # inclusivo
        },
    )

    assert respuesta.status_code == 200
    assert [p["id"] for p in respuesta.json()] == [dentro_1, dentro_2]
    # Con autoescape, "%" se busca literal (ninguna comuna lo tiene), no como comodín
    assert client.get("/publicaciones", params={"comuna": "%"}).json() == []


def test_delete_devuelve_204_y_luego_get_404(client: TestClient):
    creada = client.post("/publicaciones", json=DATOS).json()

    respuesta = client.delete(f"/publicaciones/{creada['id']}")

    assert respuesta.status_code == 204
    assert client.get(f"/publicaciones/{creada['id']}").status_code == 404
