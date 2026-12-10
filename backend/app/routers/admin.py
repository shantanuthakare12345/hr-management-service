from fastapi import APIRouter, Depends

from app.models.user import User
from app.services.security import require_role


router = APIRouter(
    prefix="/admin",
    tags=["Admin"]
)


@router.get("/dashboard")
def admin_dashboard(
    current_user: User = Depends(
        require_role("ADMIN")
    )
):
    return {
        "message": "Welcome to Admin Dashboard",
        "user": current_user.name,
        "role": current_user.role
    }