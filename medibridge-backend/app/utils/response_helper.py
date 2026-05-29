from flask import jsonify

def success_response(data=None, message="", status_code=200):
    """Unified success response format."""
    return jsonify({
        "success": True,
        "data": data if data is not None else {},
        "message": message,
        "error": ""
    }), status_code

def error_response(message="", error_code="", status_code=400):
    """Unified error response format."""
    return jsonify({
        "success": False,
        "data": {},
        "message": message,
        "error": error_code
    }), status_code
