from fastapi import APIRouter, Request, Response, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete, desc, asc
from sqlalchemy.sql import func

from app.database import get_db
from app.models import Submission, Admin
from app.schemas import SubmissionOut, AdminLogin, AdminOut
from app.services.auth import verify_password, hash_password
from app.services.session import create_session_cookie, get_current_admin_username, COOKIE_NAME
from app.services.oss import get_oss_client

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.post("/login")
async def admin_login(
    payload: AdminLogin,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Admin).where(Admin.username == payload.username))
    admin = result.scalar_one_or_none()

    if not admin:
        raise HTTPException(status_code=401, detail="用户名或密码错误")

    if not await verify_password(payload.password, admin.password_hash):
        raise HTTPException(status_code=401, detail="用户名或密码错误")

    cookie = create_session_cookie(admin.username)
    response.set_cookie(
        key=COOKIE_NAME,
        value=cookie,
        httponly=True,
        secure=False,
        samesite="lax",
        max_age=86400,
    )
    return {"success": True}


@router.post("/logout")
async def admin_logout(response: Response):
    response.delete_cookie(key=COOKIE_NAME)
    return {"success": True}


@router.get("/me", response_model=AdminOut)
async def admin_me(
    username: str = Depends(get_current_admin_username),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Admin).where(Admin.username == username))
    admin = result.scalar_one_or_none()
    if not admin:
        raise HTTPException(status_code=401, detail="管理员不存在")
    return admin


@router.get("/submissions", response_model=dict)
async def list_submissions(
    name: str = Query(None),
    student_id: str = Query(None),
    start_date: str = Query(None),
    end_date: str = Query(None),
    sort_by: str = Query("submitted_at"),
    sort_order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=500),
    _: str = Depends(get_current_admin_username),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Submission)
    count_stmt = select(func.count()).select_from(Submission)

    if name:
        stmt = stmt.where(Submission.name.ilike(f"%{name}%"))
        count_stmt = count_stmt.where(Submission.name.ilike(f"%{name}%"))

    if student_id:
        stmt = stmt.where(Submission.student_id.ilike(f"%{student_id}%"))
        count_stmt = count_stmt.where(Submission.student_id.ilike(f"%{student_id}%"))

    if start_date:
        stmt = stmt.where(Submission.submitted_at >= start_date)
        count_stmt = count_stmt.where(Submission.submitted_at >= start_date)

    if end_date:
        stmt = stmt.where(Submission.submitted_at <= end_date)
        count_stmt = count_stmt.where(Submission.submitted_at <= end_date)

    if sort_by in {"name", "student_id", "submitted_at", "file_name", "file_size"}:
        order_col = getattr(Submission, sort_by)
        if sort_order == "asc":
            stmt = stmt.order_by(asc(order_col))
        else:
            stmt = stmt.order_by(desc(order_col))
    else:
        stmt = stmt.order_by(desc(Submission.submitted_at))

    total_result = await db.execute(count_stmt)
    total = total_result.scalar()

    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)

    result = await db.execute(stmt)
    items = result.scalars().all()

    return {
        "items": [SubmissionOut.model_validate(s) for s in items],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/submissions/{submission_id}/download")
async def download_submission(
    submission_id: str,
    _: str = Depends(get_current_admin_username),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Submission).where(Submission.id == submission_id))
    submission = result.scalar_one_or_none()

    if not submission:
        raise HTTPException(status_code=404, detail="记录不存在")

    presigned_url = get_oss_client().get_presigned_url(submission.oss_key, expire=3600)
    return {"download_url": presigned_url}


@router.delete("/submissions/{submission_id}")
async def delete_submission(
    submission_id: str,
    _: str = Depends(get_current_admin_username),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Submission).where(Submission.id == submission_id))
    submission = result.scalar_one_or_none()

    if not submission:
        raise HTTPException(status_code=404, detail="记录不存在")

    get_oss_client().delete_file(submission.oss_key)

    await db.execute(delete(Submission).where(Submission.id == submission_id))
    await db.commit()

    return {"success": True}
