"""SQLAlchemy declarative base for all Elderly Companion models."""

from sqlalchemy import MetaData
from sqlalchemy.orm import DeclarativeBase

#: Stable constraint names keep Alembic migrations predictable. PostgreSQL
#: limits identifiers to 63 characters, so the templates stay short.
NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    """Base class shared by every ORM model.

    The primary key is intentionally not defined here so each table can pick
    the identifier type that matches its domain. Every domain table uses UUID
    primary keys through :class:`~app.db.mixins.UUIDPrimaryKeyMixin`.
    """

    metadata = MetaData(naming_convention=NAMING_CONVENTION)


__all__ = ["Base", "NAMING_CONVENTION"]
