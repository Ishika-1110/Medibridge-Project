EMERGENCY_KEYWORDS = [
    "emergency",
    "urgent",
    "critical",
    "dying",
    "unconscious",
    "accident",
    "heart attack",
    "not breathing",
    "bleeding",
    "overdose",
    "poisoning",
    "ambulance",
    "hospital now",
]

EMERGENCY_RESPONSE = (
    "⚠️ This sounds like a medical emergency. Please:\n"
    "1. Call 112 (National Emergency) immediately\n"
    "2. Call 108 (Ambulance Service)\n"
    "3. Contact your nearest hospital directly\n"
    "MediBridge is not an emergency service. Please\n"
    "seek immediate professional medical help."
)

INTENTS = [
    {
        "name": "GREETING",
        "keywords": ["hello", "hi", "hey", "good morning", "good evening", "namaste"],
        "response": (
            "Hello! Welcome to MediBridge. I can help you with platform usage, "
            "order tracking, and kit information. How can I assist you today?"
        ),
    },
    {
        "name": "WHAT_IS_MEDIBRIDGE",
        "keywords": [
            "what is medibridge",
            "about medibridge",
            "what does medibridge do",
            "platform info",
            "how does this work",
        ],
        "response": (
            "MediBridge is a centralized medicine redistribution platform. "
            "Pharmacies and hospitals with surplus medicines can list them, and NGOs or "
            "hospitals in need can purchase them at regulated prices. Everything is verified and traceable."
        ),
    },
    {
        "name": "HOW_TO_REGISTER",
        "keywords": ["how to register", "sign up", "create account", "how to join", "registration", "new account"],
        "response": (
            "To register on MediBridge: click Register on the homepage, select your role (Seller or Buyer), "
            "fill in your details, and submit. Your account will be reviewed and approved by our admin team "
            "before you can access platform features."
        ),
    },
    {
        "name": "HOW_TO_LIST_MEDICINE",
        "keywords": ["list medicine", "add medicine", "sell medicine", "how to list", "upload medicine", "post medicine"],
        "response": (
            "To list a medicine: log in as a Seller, go to your dashboard, click List New Medicine, fill "
            "in the medicine details including batch number, expiry date, quantity and MRP, confirm the "
            "medicines are sealed and unused, then submit. Your listing will be live immediately."
        ),
    },
    {
        "name": "HOW_TO_BUY",
        "keywords": ["how to buy", "purchase medicine", "order medicine", "how to order", "buy kit", "request medicine"],
        "response": (
            "To purchase medicines or kits: log in as a Buyer, browse the inventory from your dashboard, "
            "select the medicine or kit you need, choose your quantity, and submit a purchase request. "
            "Once approved, you will be directed to complete payment."
        ),
    },
    {
        "name": "ORDER_STATUS",
        "keywords": ["order status", "track order", "where is my order", "delivery status", "my order", "order tracking", "shipment"],
        "response": (
            "To track your order: go to your Buyer Dashboard, click My Orders, and select the order "
            "you want to track. You will see a full delivery timeline from dispatch to delivery. You can "
            "also confirm receipt from the order detail page."
        ),
    },
    {
        "name": "PAYMENT_HELP",
        "keywords": ["payment", "how to pay", "pay online", "cod", "cash on delivery", "upi", "card", "payment failed", "invoice"],
        "response": (
            "MediBridge supports two payment methods: Online (UPI or Card via Razorpay) and Cash on "
            "Delivery for verified entities. Your invoice is auto-generated after successful payment and "
            "can be downloaded from your order detail page."
        ),
    },
    {
        "name": "KIT_FEVER",
        "keywords": ["fever kit", "what is fever kit", "fever medicine kit", "fever kit contents"],
        "response": (
            "A Fever Kit is a pre-assembled bundle of medicines commonly used to manage fever symptoms. "
            "It is curated by verified sellers and approved for redistribution. For specific medical advice "
            "on treatment, please consult a licensed doctor."
        ),
    },
    {
        "name": "KIT_DIABETES",
        "keywords": ["diabetes kit", "what is diabetes kit", "diabetes medicine kit", "diabetic kit"],
        "response": (
            "A Diabetes Kit is a pre-assembled bundle of medicines commonly used in diabetes management. "
            "It is curated by verified sellers. For specific treatment guidance, please consult a licensed doctor."
        ),
    },
    {
        "name": "KIT_FIRST_AID",
        "keywords": ["first aid kit", "what is first aid kit", "first aid", "emergency kit contents"],
        "response": (
            "A First Aid Kit on MediBridge contains basic medical supplies and medicines for initial "
            "emergency response. For serious emergencies, please contact medical professionals immediately."
        ),
    },
    {
        "name": "KIT_BP",
        "keywords": ["bp kit", "blood pressure kit", "bp care kit", "hypertension kit"],
        "response": (
            "A BP Care Kit is a pre-assembled bundle of medicines commonly used in blood pressure "
            "management. For diagnosis or treatment advice, please consult a licensed doctor."
        ),
    },
    {
        "name": "KIT_GENERAL",
        "keywords": ["kit", "what kits", "available kits", "types of kits", "medicine kit"],
        "response": (
            "MediBridge offers several kit types: Fever Kit, Diabetes Kit, First Aid Kit, BP Care Kit, "
            "Wound Care Kit, and General Kit. Each kit is curated by verified sellers. Browse the Kit "
            "Inventory in your dashboard to see what is available."
        ),
    },
    {
        "name": "CONTACT_SUPPORT",
        "keywords": ["contact", "support", "help", "email", "phone", "reach out", "customer care", "complaint"],
        "response": (
            "For platform support, you can reach MediBridge at support@medibridge.in or call our helpline at "
            "1800-XXX-XXXX (Mon–Fri, 9am–6pm). For urgent medical help, please contact your nearest hospital directly."
        ),
    },
    {
        "name": "MEDICINE_RECOMMENDATION",
        "keywords": [
            "which medicine",
            "recommend medicine",
            "suggest medicine",
            "what medicine should",
            "medicine for fever",
            "medicine for cold",
            "medicine for diabetes",
            "dosage",
            "how much medicine",
            "medicine dose",
        ],
        "response": (
            "I'm sorry, I cannot recommend medicines or dosages. MediBridge is a redistribution platform, "
            "not a medical advice service. Please consult a licensed doctor for any medical guidance."
        ),
    },
    {
        "name": "GOODBYE",
        "keywords": ["bye", "goodbye", "thanks", "thank you", "that is all", "ok thanks", "done"],
        "response": (
            "Thank you for using MediBridge! If you need further help, feel free to ask anytime. "
            "Stay healthy!"
        ),
    },
]

FALLBACK_RESPONSE = (
    "I'm not sure I understood that. I can help you with platform usage, order tracking, kit "
    "information, or general queries. Could you rephrase your question?"
)


def get_bot_response(user_message: str) -> dict:
    message = (user_message or "").strip().lower()

    if any(keyword in message for keyword in EMERGENCY_KEYWORDS):
        return {
            "response": EMERGENCY_RESPONSE,
            "intent": "EMERGENCY",
            "is_emergency": True,
        }

    for intent in INTENTS:
        if any(keyword in message for keyword in intent["keywords"]):
            return {
                "response": intent["response"],
                "intent": intent["name"],
                "is_emergency": False,
            }

    return {
        "response": FALLBACK_RESPONSE,
        "intent": "FALLBACK",
        "is_emergency": False,
    }
