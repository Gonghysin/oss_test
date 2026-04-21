from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class SubmissionCreate(BaseModel):
    name: str
    student_id: str


class SubmissionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    student_id: str
    file_name: str
    file_url: str
    file_size: int
    file_type: str
    oss_key: str
    submitted_at: datetime
    ip_address: Optional[str] = None


class AdminLogin(BaseModel):
    username: str
    password: str


class AdminOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    username: str
    created_at: datetime
