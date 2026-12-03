from rest_framework import permissions
from rest_framework.authentication import SessionAuthentication


class SessionAuth401(SessionAuthentication):
    """Session login with CSRF checks, returning 401 (not 403) when not logged in."""

    def authenticate_header(self, request):
        return 'Session'


def get_role(user):
    if not user or not user.is_authenticated:
        return None
    if user.is_superuser:
        return 'ADMIN'
    profile = getattr(user, 'profile', None)
    return profile.role if profile else 'MEMBER'


def get_department_id(user):
    profile = getattr(user, 'profile', None)
    return profile.department_id if profile else None


class RBACPermission(permissions.BasePermission):
    """
    Super Admin: everything.
    Department Manager: read all, write only inside the assigned department.
    Student/Alumnus: read, and create only where the view allows it (own records).
    Delete: Super Admin only.
    """
    message = 'Your role does not allow this action.'

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated):
            return False
        role = get_role(user)
        if request.method in permissions.SAFE_METHODS:
            return True
        if request.method == 'POST':
            return role in ('ADMIN', 'MANAGER') or getattr(view, 'member_can_create', False)
        if request.method == 'DELETE':
            return role == 'ADMIN'
        return role in ('ADMIN', 'MANAGER')

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        role = get_role(request.user)
        if role == 'ADMIN':
            return True
        if role == 'MANAGER':
            return obj.department_id == get_department_id(request.user)
        return False
