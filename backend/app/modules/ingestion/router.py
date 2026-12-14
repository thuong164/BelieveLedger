from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.audit import log_audit
from app.core.cache import bump_user_data_version_db
from app.core.database import get_db
from app.core.security import require_roles
from app.core.storage import MinioUnavailableError, minio_service
from app.models import DataSource, Document, DocumentStatus, User, UserRole
from app.modules.ingestion.schemas import XmlInvoiceVerifyOut
from app.modules.ingestion.service import (
    _doc_out,
    parse_electronic_invoice_xml,
    preview_upload_normalization,
    process_document,
)

router = APIRouter()


@router.post("/ingestion/preview/{source_type}")
async def preview_upload(
    source_type: str,
    request: Request,
    user: User = Depends(require_roles(UserRole.HKD)),
):
    try:
        DataSource(source_type)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Nguồn dữ liệu không hợp lệ") from exc

    form = await request.form()
    file = form.get("file")
    if not file or not hasattr(file, "read"):
        raise HTTPException(status_code=400, detail="Thiếu file upload")

    MAX_UPLOAD_SIZE = 50 * 1024 * 1024
    content = await file.read(MAX_UPLOAD_SIZE + 1)
    if len(content) > MAX_UPLOAD_SIZE:
        raise HTTPException(status_code=413, detail="File quá lớn (tối đa 50MB)")
    filename = getattr(file, "filename", "upload.csv")
    try:
        return preview_upload_normalization(content, filename)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/ingestion/upload/{source_type}")
async def upload_document(
    source_type: str,
    request: Request,
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    try:
        source = DataSource(source_type)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Nguồn dữ liệu không hợp lệ") from exc

    form = await request.form()
    file = form.get("file")
    if not file or not hasattr(file, "read"):
        raise HTTPException(status_code=400, detail="Thiếu file upload")

    MAX_UPLOAD_SIZE = 50 * 1024 * 1024  # 50MB - tránh OOM từ file quá lớn
    content = await file.read(MAX_UPLOAD_SIZE + 1)
    if len(content) > MAX_UPLOAD_SIZE:
        raise HTTPException(status_code=413, detail="File quá lớn (tối đa 50MB)")
    filename = getattr(file, "filename", "upload.csv")
    try:
        minio_path = minio_service.upload_file(content, filename)
    except MinioUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    doc = Document(
        owner_id=user.id,
        filename=filename,
        source_type=source,
        minio_path=minio_path,
        status=DocumentStatus.UPLOADED,
    )
    db.add(doc)
    await db.flush()

    try:
        txs = await process_document(db, doc, content, user)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    await log_audit(
        db, user.id, "upload", "document",
        {"filename": filename, "source": source.value, "rows": len(txs)},
        request.client.host if request.client else None,
    )
    await bump_user_data_version_db(db, user.id)
    return {"document": _doc_out(doc), "transactions_imported": len(txs)}


@router.get("/ingestion/documents")
async def list_documents(
    limit: Optional[int] = None,
    offset: int = 0,
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    safe_limit = max(1, min(limit or 500, 500))
    query = (
        select(Document)
        .where(Document.owner_id == user.id)
        .order_by(Document.created_at.desc())
        .limit(safe_limit)
        .offset(max(0, offset))
    )
    result = await db.execute(query)
    return [_doc_out(d) for d in result.scalars().all()]


@router.post("/ingestion/verify-xml", response_model=XmlInvoiceVerifyOut)
async def verify_xml_invoice(
    request: Request,
    user: User = Depends(require_roles(UserRole.HKD, UserRole.BANK, UserRole.TAX, UserRole.ADMIN)),
):
    form = await request.form()
    file = form.get("file")
    if not file:
        raise HTTPException(status_code=400, detail="Thiếu file XML hóa đơn")
    content = await file.read()
    MAX_XML_SIZE = 10 * 1024 * 1024  # 10MB
    if len(content) > MAX_XML_SIZE:
        raise HTTPException(status_code=413, detail="File XML quá lớn (tối đa 10MB)")
    if b"<!DOCTYPE" in content or b"<!ENTITY" in content:
        raise HTTPException(status_code=400, detail="File XML chứa thực thể không hợp lệ vì lý do an toàn")
    filename = getattr(file, "filename", "invoice.xml")
    try:
        res = parse_electronic_invoice_xml(content, filename)
        return res
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Lỗi đọc file XML: {exc}")
