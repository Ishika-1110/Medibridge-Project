from flask import Blueprint, request
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
from .. import db, limiter
from ..models.chatbot_log import ChatbotLog
from ..services.chatbot_engine import get_bot_response
from ..utils.response_helper import success_response, error_response

chatbot_bp = Blueprint("chatbot", __name__)


@chatbot_bp.route("/message", methods=["POST"])
@limiter.limit("60 per hour")
def chatbot_message():
    verify_jwt_in_request(optional=True)
    data = request.get_json(silent=True) or {}

    message = (data.get("message") or "").strip()
    session_id = (data.get("session_id") or "").strip()

    if not message:
        return error_response("message is required", "MESSAGE_REQUIRED", 400)
    if not session_id:
        return error_response("session_id is required", "SESSION_ID_REQUIRED", 400)

    result = get_bot_response(message)
    identity = get_jwt_identity()
    user_id = int(identity) if identity is not None else None

    try:
        log = ChatbotLog(
            user_id=user_id,
            session_id=session_id,
            user_message=message,
            bot_response=result["response"],
            is_emergency=result["is_emergency"],
            matched_intent=result["intent"],
        )
        db.session.add(log)
        db.session.commit()
    except Exception as exc:
        db.session.rollback()
        return error_response(f"Unable to process chatbot message: {str(exc)}", "CHATBOT_LOG_FAILED", 500)

    return success_response(
        data={
            "response": result["response"],
            "is_emergency": result["is_emergency"],
            "intent": result["intent"],
        }
    )
