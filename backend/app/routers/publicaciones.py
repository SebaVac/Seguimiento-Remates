from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Publicacion
from app.schemas import MAX_BIGINT, Estado, PublicacionIn, PublicacionOut, Tipo

router = APIRouter(prefix="/publicaciones", tags=["publicaciones"])

DbSession = Annotated[Session, Depends(get_db)]

# Documenta en OpenAPI (/docs) la respuesta 404 de las rutas por id
RESPUESTA_404 = {
    404: {
        "description": "Publicación no encontrada",
        "content": {
            "application/json": {"example": {"detail": "Publicación no encontrada"}}
        },
    }
}


def obtener_o_404(db: Session, publicacion_id: int) -> Publicacion:
    publicacion = db.get(Publicacion, publicacion_id)
    if publicacion is None:
        raise HTTPException(status_code=404, detail="Publicación no encontrada")
    return publicacion


@router.post("", response_model=PublicacionOut, status_code=status.HTTP_201_CREATED)
def crear_publicacion(datos: PublicacionIn, db: DbSession) -> Publicacion:
    publicacion = Publicacion(**datos.model_dump())
    db.add(publicacion)
    db.commit()
    db.refresh(publicacion)
    return publicacion


@router.get("", response_model=list[PublicacionOut])
def listar_publicaciones(
    db: DbSession,
    tipo: Tipo | None = None,
    estado: Estado | None = None,
    comuna: Annotated[str | None, Query(max_length=60)] = None,
    precio_min: Annotated[int | None, Query(ge=0, le=MAX_BIGINT)] = None,
    precio_max: Annotated[int | None, Query(ge=0, le=MAX_BIGINT)] = None,
) -> list[Publicacion]:
    # Cada filtro presente agrega un WHERE; SQLAlchemy los une con AND.
    consulta = select(Publicacion)
    if tipo is not None:
        consulta = consulta.where(Publicacion.tipo == tipo)
    if estado is not None:
        consulta = consulta.where(Publicacion.estado == estado)
    if comuna and comuna.strip():
        # autoescape: un "%" o "_" escrito por el usuario se busca literal, no como comodín
        consulta = consulta.where(
            Publicacion.comuna.icontains(comuna.strip(), autoescape=True)
        )
    if precio_min is not None:
        consulta = consulta.where(Publicacion.precio >= precio_min)
    if precio_max is not None:
        consulta = consulta.where(Publicacion.precio <= precio_max)
    return list(db.scalars(consulta.order_by(Publicacion.id)))


@router.get("/{publicacion_id}", response_model=PublicacionOut, responses=RESPUESTA_404)
def obtener_publicacion(publicacion_id: int, db: DbSession) -> Publicacion:
    return obtener_o_404(db, publicacion_id)


@router.put("/{publicacion_id}", response_model=PublicacionOut, responses=RESPUESTA_404)
def reemplazar_publicacion(
    publicacion_id: int, datos: PublicacionIn, db: DbSession
) -> Publicacion:
    publicacion = obtener_o_404(db, publicacion_id)
    for campo, valor in datos.model_dump().items():
        setattr(publicacion, campo, valor)
    db.commit()
    db.refresh(publicacion)
    return publicacion


@router.delete(
    "/{publicacion_id}", status_code=status.HTTP_204_NO_CONTENT, responses=RESPUESTA_404
)
def eliminar_publicacion(publicacion_id: int, db: DbSession) -> Response:
    publicacion = obtener_o_404(db, publicacion_id)
    db.delete(publicacion)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
