from fastapi import APIRouter, Depends

from app.models.user import User
from app.services.security import require_role


router = APIRouter(
    prefix="/hr",
    tags=["HR"]
)


@router.get("/dashboard")
def hr_dashboard(
    current_user: User = Depends(
        require_role("HR")
    )
):
    return {
        "message": "Welcome to HR Dashboard",
        "user": current_user.name,
        "role": current_user.role
    }