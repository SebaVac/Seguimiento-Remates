# Seguimiento Remates

Aplicación web para registrar y seguir publicaciones de propiedades y autos en remate.
Permite crear, editar, eliminar y ver el detalle de cada publicación, y filtrar el listado por tipo, estado, comuna y rango de precio.

![Pantalla principal de la aplicación](docs/captura.png)

## Stack

| Parte         | Tecnología                                                     |
| ------------- | -------------------------------------------------------------- |
| Backend       | Python, FastAPI, SQLAlchemy 2.0, Pydantic, pydantic-settings   |
| Base de datos | PostgreSQL 17 (en Docker) con el driver psycopg 3              |
| Frontend      | React 19 + Vite 8, en JavaScript, sin librerías de UI ni router |
| Tests         | pytest + TestClient de FastAPI, sobre SQLite en memoria        |

## Requisitos

- Git
- Docker Desktop (para PostgreSQL)
- Python 3.12 o superior (probado con 3.14)
- Node.js 20.19+ o 22.12+ (lo exige Vite 8)

## Cómo correrlo en Windows (cmd)

**1. Clonar el repositorio y crear el `.env`**

```cmd
git clone https://github.com/SebaVac/Seguimiento-Remates.git
cd Seguimiento-Remates
copy .env.example .env
```

**2. Levantar PostgreSQL**

```cmd
docker compose up -d
```

Queda escuchando en `127.0.0.1:5433`. Los datos se guardan en el volumen `pgdata`, así que no se pierden al detener el contenedor.

**3. Instalar y levantar el backend**

```cmd
cd backend
python -m venv .venv
.venv\Scripts\activate.bat
pip install -r requirements.txt
uvicorn app.main:app --reload
```

La API queda en <http://localhost:8000> y su documentación interactiva en <http://localhost:8000/docs>. Al arrancar, crea la tabla `publicaciones` si no existe.

**4. Instalar y levantar el frontend** (en otra ventana de cmd, desde la carpeta del repositorio)

```cmd
cd frontend
npm install
npm run dev
```

Abrir <http://localhost:5173>. El backend debe estar corriendo.

## Endpoints

| Método   | Ruta                  | Descripción                                | Respuestas    |
| -------- | --------------------- | ------------------------------------------ | ------------- |
| `GET`    | `/health`             | Indica que la API está viva                | 200           |
| `POST`   | `/publicaciones`      | Crea una publicación                       | 201, 422      |
| `GET`    | `/publicaciones`      | Lista publicaciones (acepta filtros)       | 200, 422      |
| `GET`    | `/publicaciones/{id}` | Obtiene una publicación                    | 200, 404, 422 |
| `PUT`    | `/publicaciones/{id}` | Reemplaza todos los datos de una publicación | 200, 404, 422 |
| `DELETE` | `/publicaciones/{id}` | Elimina una publicación                    | 204, 404, 422 |

Campos de una publicación:

| Campo          | Regla                                                         |
| -------------- | ------------------------------------------------------------- |
| `titulo`       | Texto de 3 a 120 caracteres (sin contar espacios al inicio o al final) |
| `tipo`         | `propiedad` o `auto`                                          |
| `precio`       | Entero mayor que 0, en pesos chilenos                         |
| `comuna`       | Texto de 2 a 60 caracteres (sin contar espacios al inicio o al final) |
| `estado`       | `proximo`, `realizado` o `cancelado`; por defecto `proximo`   |
| `fecha_remate` | Fecha obligatoria, formato `AAAA-MM-DD`                       |

### Filtros de `GET /publicaciones`

Todos son opcionales y se pueden combinar; se aplican juntos (deben cumplirse todos).

| Parámetro    | Ejemplo               | Comportamiento                                             |
| ------------ | --------------------- | ---------------------------------------------------------- |
| `tipo`       | `?tipo=auto`          | Igual a `propiedad` o `auto`; otro valor responde 422      |
| `estado`     | `?estado=proximo`     | Igual a `proximo`, `realizado` o `cancelado`; otro valor responde 422 |
| `comuna`     | `?comuna=condes`      | Contiene el texto, sin distinguir mayúsculas. `%` y `_` se buscan literalmente |
| `precio_min` | `?precio_min=5000000` | Precio mayor o igual (inclusivo)                           |
| `precio_max` | `?precio_max=9000000` | Precio menor o igual (inclusivo)                           |

Ejemplo: `GET /publicaciones?tipo=propiedad&comuna=condes&precio_min=90000000&precio_max=120000000`

El filtrado se hace en la consulta SQL, no en Python.

## Tests

Desde `backend\`, con el entorno virtual activado:

```cmd
pytest
```

Los tests **usan SQLite en memoria, no PostgreSQL**:

- No necesitan Docker ni el archivo `.env`.
- Nunca tocan los datos reales.
- Cada test parte con una base vacía.

`tests/conftest.py` lo logra reemplazando la conexión de la app con `app.dependency_overrides`.

Hay 7 tests: `/health`, crear y obtener, validación de precio, 404, `PUT`, `DELETE` y filtros combinados.

Como corren sobre SQLite, no verifican el comportamiento propio de PostgreSQL.

## Decisiones

- **Validación en dos capas.**
  - **Pydantic** (`app/schemas.py`) valida cada request y, si algo está mal, responde 422 con el detalle por campo. El frontend muestra esos errores junto a cada campo.
  - **La base de datos** refuerza parte de las reglas: restricciones `CHECK` para `tipo`, `estado` y `precio > 0`, largos máximos y columnas obligatorias. Los largos mínimos solo se validan en la API.
- **`PUT` es un reemplazo completo.** Hay que enviar todos los campos; si se omite `estado`, vuelve a `proximo`. Además, se rechazan los campos desconocidos (422).
- **Proxy de Vite.** El frontend llama a `/api/...` y Vite lo reenvía a `http://localhost:8000` quitando `/api` (ver `frontend/vite.config.js`). Para el navegador todo viene del mismo origen, por eso el backend no necesita configurar CORS.
- **`127.0.0.1` en lugar de `localhost`.** PostgreSQL se publica solo en `127.0.0.1` (IPv4) para no exponerlo a la red. La conexión usa esa misma dirección, porque en Windows `localhost` puede intentar primero IPv6 (`::1`).

## Limitaciones

- **Sin autenticación:** cualquiera con acceso a la API puede crear, editar o eliminar.
- **Sin migraciones:** las tablas se crean con `create_all` al arrancar. Eso crea las tablas que faltan, pero no modifica las existentes. Cambiar una columna requiere ajustar la base a mano.
- **Sin paginación:** `GET /publicaciones` devuelve todos los resultados.
- **No está desplegado:** solo está preparado para desarrollo local. El proxy de `/api` existe solo en el servidor de desarrollo de Vite.
- **La búsqueda por comuna distingue tildes y la ñ:** `maipu` no encuentra "Maipú" y `nunoa` no encuentra "Ñuñoa".

## Estructura

```
.
├── docker-compose.yml        # PostgreSQL 17
├── .env.example              # plantilla de variables de entorno
├── docs/captura.png
├── backend/
│   ├── requirements.txt
│   ├── pytest.ini
│   ├── app/
│   │   ├── main.py           # crea la app, las tablas y registra las rutas
│   │   ├── config.py         # lee DATABASE_URL desde el .env
│   │   ├── database.py       # conexión y sesiones de SQLAlchemy
│   │   ├── models.py         # tabla publicaciones
│   │   ├── schemas.py        # validación con Pydantic
│   │   └── routers/publicaciones.py
│   └── tests/
└── frontend/
    ├── vite.config.js        # proxy /api -> localhost:8000
    └── src/
        ├── api.js            # todas las llamadas con fetch
        ├── App.jsx
        └── components/       # formulario, filtros, tabla y panel de detalle
```

## Uso de IA

Proyecto desarrollado con apoyo de Claude Code (generación de código y documentación) y de Claude como mentor. Probé la aplicación y revisé los cambios por etapas.