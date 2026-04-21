from fastapi import APIRouter, UploadFile, File, Form, Request, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List
import uuid

from app.database import get_db
from app.models import Submission
from app.services.oss import get_oss_client
from app.schemas import SubmissionOut

router = APIRouter(prefix="/api/submissions", tags=["submissions"])


@router.post("", response_model=list[SubmissionOut], status_code=status.HTTP_201_CREATED)
async def create_submission(
    request: Request,
    name: str = Form(...),
    student_id: str = Form(...),
    files: List[UploadFile] = File(...),
    db: AsyncSession = Depends(get_db),
):
    if not name.strip() or not student_id.strip():
        raise HTTPException(status_code=400, detail="姓名和学号不能为空")

    if not files or len(files) == 0:
        raise HTTPException(status_code=400, detail="请上传至少一个附件")

    results: list[SubmissionOut] = []

    for file in files:
        if not file.filename:
            continue

        file_bytes = await file.read()
        if len(file_bytes) == 0:
            continue

        upload_result = get_oss_client().upload_file(file_bytes, file.filename)

        submission = Submission(
            id=str(uuid.uuid4()),
            name=name.strip(),
            student_id=student_id.strip(),
            file_name=file.filename,
            file_url=upload_result["file_url"],
            file_size=len(file_bytes),
            file_type=file.content_type or "application/octet-stream",
            oss_key=upload_result["oss_key"],
            ip_address=request.client.host if request.client else None,
        )

        db.add(submission)
        await db.flush()
        await db.refresh(submission)
        results.append(SubmissionOut.model_validate(submission))

    await db.commit()
    return results
