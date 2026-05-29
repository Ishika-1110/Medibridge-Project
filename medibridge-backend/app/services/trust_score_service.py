from datetime import datetime
from sqlalchemy import func
from .. import db
from ..models.rating import Rating
from ..models.seller_trust_score import SellerTrustScore

def recalculate_trust_score(seller_id):
    # Fetch all visible ratings for this seller to calculate aggregates
    ratings = db.session.query(Rating).filter_by(seller_id=seller_id, is_visible=True).all()
    
    total_ratings = len(ratings)
    average_score = 0.00
    five_star_count = 0
    four_star_count = 0
    three_star_count = 0
    two_star_count = 0
    one_star_count = 0

    if total_ratings > 0:
        total_score_sum = sum(r.score for r in ratings)
        average_score = float(total_score_sum) / total_ratings
        five_star_count = sum(1 for r in ratings if r.score == 5)
        four_star_count = sum(1 for r in ratings if r.score == 4)
        three_star_count = sum(1 for r in ratings if r.score == 3)
        two_star_count = sum(1 for r in ratings if r.score == 2)
        one_star_count = sum(1 for r in ratings if r.score == 1)

    # Determine trust level based on thresholds
    trust_level = "unrated"
    if total_ratings < 3:
        trust_level = "unrated"
    elif average_score >= 4.5 and total_ratings >= 50:
        trust_level = "platinum"
    elif average_score >= 4.0 and total_ratings >= 25:
        trust_level = "gold"
    elif average_score >= 3.0 and total_ratings >= 10:
        trust_level = "silver"
    elif average_score >= 1.0 and total_ratings >= 3:
        trust_level = "bronze"

    # Upsert the seller trust score record
    trust_score = db.session.query(SellerTrustScore).filter_by(seller_id=seller_id).first()
    if not trust_score:
        trust_score = SellerTrustScore(seller_id=seller_id)
        db.session.add(trust_score)
    
    trust_score.total_ratings = total_ratings
    trust_score.average_score = average_score
    trust_score.five_star_count = five_star_count
    trust_score.four_star_count = four_star_count
    trust_score.three_star_count = three_star_count
    trust_score.two_star_count = two_star_count
    trust_score.one_star_count = one_star_count
    trust_score.trust_level = trust_level
    trust_score.last_calculated_at = datetime.utcnow()

    db.session.flush()
    return trust_score
