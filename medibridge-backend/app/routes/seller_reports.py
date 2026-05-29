import os
from flask import Blueprint, request, jsonify, send_file, after_this_request
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..services.report_service import generate_seller_sales_report
from ..utils.audit_logger import log_action, REPORT_GENERATED_SELLER
from ..models.users import User

seller_reports_bp = Blueprint('seller_reports', __name__)

@seller_reports_bp.route('/reports/sales', methods=['GET'])
@jwt_required()
def download_sales_report():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user or user.role != 'seller' or user.status != 'approved':
        return jsonify({"success": False, "message": "Unauthorized"}), 403
        
    date_from = request.args.get('date_from')
    date_to = request.args.get('date_to')
    fmt = request.args.get('format', 'pdf')
    
    if not date_from or not date_to:
        return jsonify({"success": False, "message": "Missing date range parameters"}), 400
        
    if date_from > date_to:
        return jsonify({"success": False, "message": "Invalid date range"}), 400
        
    try:
        filepath, _ = generate_seller_sales_report(user.id, date_from, date_to, fmt)
        log_action(user.id, REPORT_GENERATED_SELLER, 'User', user.id, {"date_from": date_from, "date_to": date_to, "format": fmt})
        
        @after_this_request
        def remove_file(response):
            try:
                os.remove(filepath)
            except Exception as e:
                pass
            return response
            
        return send_file(filepath, as_attachment=True, download_name=os.path.basename(filepath))
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500


@seller_reports_bp.route('/reports/sales/preview', methods=['GET'])
@jwt_required()
def preview_sales_report():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user or user.role != 'seller' or user.status != 'approved':
        return jsonify({"success": False, "message": "Unauthorized"}), 403
        
    date_from = request.args.get('date_from')
    date_to = request.args.get('date_to')
    
    if not date_from or not date_to:
        return jsonify({"success": False, "message": "Missing date parameters"}), 400
        
    try:
        _, report_data = generate_seller_sales_report(user.id, date_from, date_to, 'json')
        return jsonify({"success": True, "data": report_data})
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500
