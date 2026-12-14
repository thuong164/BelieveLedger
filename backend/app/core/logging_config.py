import logging


def configure_logging() -> None:
    """Chỉ log ERROR trở lên - tắt SQLAlchemy/uvicorn INFO."""
    logging.basicConfig(
        level=logging.ERROR,
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
        force=True,
    )
    for name in (
        "uvicorn",
        "uvicorn.error",
        "uvicorn.access",
        "sqlalchemy",
        "sqlalchemy.engine",
        "sqlalchemy.engine.Engine",
        "asyncio",
    ):
        logging.getLogger(name).setLevel(logging.ERROR)
