import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from sqlalchemy.ext.asyncio import AsyncSession

from app.database import AsyncSessionLocal
from app.models import Admin
from app.services.auth import hash_password


async def seed():
    async with AsyncSessionLocal() as session:
        result = await session.execute(
            __import__("sqlalchemy", fromlist=["select"]).select(Admin).where(Admin.username == "admin")
        )
        existing = result.scalar_one_or_none()

        if existing:
            print("Admin user already exists")
            return

        hashed = await hash_password("admin123")
        admin = Admin(username="admin", password_hash=hashed)
        session.add(admin)
        await session.commit()
        print("Admin user created: username=admin, password=admin123")


if __name__ == "__main__":
    asyncio.run(seed())
