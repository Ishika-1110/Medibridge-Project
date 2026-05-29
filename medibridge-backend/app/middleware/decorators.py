from functools import wraps
from flask import jsonify
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
from ..models.users import User
from ..utils.response_helper import error_response

def role_required(*roles):
    """
    Decorator to ensure the user has one of the allowed roles.
    Internally calls verify_jwt_in_request().
    """
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            user_id = int(get_jwt_identity())
            user = User.query.get(user_id)
            
            if not user:
                return error_response("User not found", "USER_NOT_FOUND", 404)
            
            if user.role not in roles:
                return error_response(
                    f"Forbidden: {user.role} role not allowed", 
                    "INSUFFICIENT_ROLE", 
                    403
                )
            
            return fn(*args, **kwargs)
        return wrapper
    return decorator

def approved_required(fn):
    """
    Decorator to ensure the authenticated user has status='approved'.
    Should be used AFTER role_required or jwt_required.
    """
    @wraps(fn)
    def wrapper(*args, **kwargs):
        # Already verified by role_required or manual call
        user_id = int(get_jwt_identity())
        user = User.query.get(user_id)
        
        if not user or user.status != 'approved':
            return error_response(
                "Your account is not approved. Access restricted.", 
                "USER_NOT_APPROVED", 
                403
            )
        
        return fn(*args, **kwargs)
    return wrapper
