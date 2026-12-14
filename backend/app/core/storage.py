"""
BelieveLedger - MinIO & Local Fallback Storage Service (Core Layer 0).
"""

import logging
from io import BytesIO
from pathlib import Path
from typing import Optional
from uuid import uuid4

from minio import Minio

from app.core.config import settings

logger = logging.getLogger(__name__)


class MinioUnavailableError(RuntimeError):
    """Raised when MinIO is not reachable AND local storage fallback also fails."""


class MinioService:
    def __init__(self) -> None:
        self._ready = False
        self._checked = False
        self._client: Minio | None = None

    @property
    def ready(self) -> bool:
        """Trạng thái MinIO có sẵn không (dùng cho /health)."""
        if not self._checked:
            self._ensure_bucket()
            self._checked = True
        return self._ready

    def _get_client(self) -> Minio:
        if self._client is None:
            endpoint = settings.minio_endpoint.strip()
            secure = settings.minio_secure
            if endpoint.startswith("https://"):
                endpoint = endpoint[len("https://"):]
                secure = True
            elif endpoint.startswith("http://"):
                endpoint = endpoint[len("http://"):]
                secure = False
            endpoint = endpoint.rstrip("/")

            import urllib3

            http_client = urllib3.PoolManager(
                timeout=urllib3.Timeout(connect=0.5, read=1.0),
                retries=urllib3.Retry(total=0, connect=0, read=0),
            )
            self._client = Minio(
                endpoint,
                access_key=settings.minio_access_key,
                secret_key=settings.minio_secret_key,
                secure=secure,
                http_client=http_client,
            )
        return self._client

    def _ensure_bucket(self) -> None:
        try:
            client = self._get_client()
            if not client.bucket_exists(settings.minio_bucket):
                client.make_bucket(settings.minio_bucket)
            self._ready = True
        except Exception as exc:
            logger.warning("MinIO not ready: %s. Local fallback storage will be used.", exc)
            self._ready = False

    def upload_file(self, file_data: bytes, filename: str, content_type: str = "application/octet-stream") -> str:
        if not self._ready:
            self._ensure_bucket()

        object_name = f"{uuid4().hex}/{filename}"
        if self._ready:
            try:
                self._get_client().put_object(
                    settings.minio_bucket,
                    object_name,
                    BytesIO(file_data),
                    len(file_data),
                    content_type=content_type,
                )
                return object_name
            except Exception as exc:
                logger.warning("MinIO put_object failed: %s - falling back to local file storage", exc)

        try:
            local_rel = self._write_local(object_name, file_data)
            return f"local://{local_rel}"
        except OSError as exc:
            raise MinioUnavailableError(
                f"Không thể lưu file: MinIO unavailable và local storage cũng lỗi ({exc})"
            ) from exc

    def _write_local(self, object_name: str, file_data: bytes) -> str:
        """Ghi file xuống ổ đĩa local, trả về đường dẫn tương đối trong storage/."""
        parts = object_name.split("/")
        local_dir = Path(__file__).resolve().parents[2] / "storage" / parts[0]
        local_dir.mkdir(parents=True, exist_ok=True)
        local_file = local_dir / parts[1]
        local_file.write_bytes(file_data)
        return f"{parts[0]}/{parts[1]}"

    def get_file(self, path: str) -> bytes | None:
        """Đọc file đã upload (MinIO hoặc local). Trả None nếu không tồn tại."""
        if path.startswith("local://"):
            rel = path[len("local://") :]
            local_file = Path(__file__).resolve().parents[2] / "storage" / rel
            if local_file.exists():
                return local_file.read_bytes()
            return None
        try:
            resp = self._get_client().get_object(settings.minio_bucket, path)
            data = resp.read()
            resp.close()
            resp.release_conn()
            return data
        except Exception:
            return None


minio_service = MinioService()
