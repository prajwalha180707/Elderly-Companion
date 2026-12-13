"""Curated official applications and websites for published lessons."""

from __future__ import annotations

from app.schemas.learning import LearningLocale


_RESOURCES = {
    ("smartphone-basics", "buttons-and-screen"): ("android_settings",),
    ("smartphone-basics", "connect-to-wifi"): ("android_settings",),
    ("smartphone-basics", "adjust-text-and-brightness"): ("android_settings",),
    ("whatsapp-mastery", "install-and-open-whatsapp"): ("whatsapp", "play_store"),
    ("whatsapp-mastery", "save-whatsapp-contact"): ("whatsapp",),
    ("whatsapp-mastery", "send-a-message"): ("whatsapp",),
    ("whatsapp-mastery", "send-photos-and-documents"): ("whatsapp",),
    ("whatsapp-mastery", "send-a-voice-message"): ("whatsapp",),
    ("whatsapp-mastery", "audio-and-video-calls"): ("whatsapp",),
    ("whatsapp-mastery", "whatsapp-privacy-settings"): ("whatsapp",),
    ("internet-browsing-basics", "open-a-web-browser"): ("chrome",),
    ("internet-browsing-basics", "search-for-information"): ("chrome",),
    ("internet-browsing-basics", "check-a-website-address"): ("chrome",),
    ("internet-browsing-basics", "stay-safe-on-public-wifi"): ("chrome",),
    ("digital-payments-upi", "choose-a-upi-app"): ("bhim", "google_pay", "phonepe"),
    ("digital-payments-upi", "understand-qr-codes"): ("bhim", "google_pay", "phonepe"),
    ("digital-payments-upi", "send-and-receive-payments"): ("bhim", "google_pay", "phonepe"),
    ("digital-payments-upi", "check-transaction-status"): ("bhim", "google_pay", "phonepe"),
    ("government-digital-services", "understand-digilocker"): ("digilocker",),
    ("government-digital-services", "handle-documents-safely"): ("digilocker",),
    ("government-digital-services", "understand-umang"): ("umang",),
    ("video-calling-social-media", "join-a-video-call"): ("meet", "whatsapp"),
    ("video-calling-social-media", "make-a-video-call"): ("meet", "whatsapp"),
    ("video-calling-social-media", "share-photos-safely"): ("whatsapp",),
}

_CATALOGUE = {
    "android_settings": {
        "name": "Android Settings",
        "kind": "application",
        "icon": "⚙",
        "description": {
            "en": "Built-in Android settings. Opens your phone's Settings app.",
            "hi": "Android में पहले से मौजूद सेटिंग। यह फ़ोन का Settings ऐप खोलता है।",
            "kn": "Android ನಲ್ಲಿ ಮೊದಲೇ ಇರುವ ಸೆಟ್ಟಿಂಗ್‌ಗಳು. ಇದು ಫೋನ್‌ನ Settings ಆ್ಯಪ್ ತೆರೆಯುತ್ತದೆ.",
        },
        "app_url": "https://support.google.com/android/answer/9083864",
        "website_url": "https://support.google.com/android/answer/9083864",
        "play_store_url": None,
        "android_package": "com.android.settings",
    },
    "play_store": {
        "name": "Google Play Store",
        "kind": "application",
        "icon": "▶",
        "description": {
            "en": "Google's official Android app store. Check the developer before installing.",
            "hi": "Google का आधिकारिक Android ऐप स्टोर। इंस्टॉल करने से पहले डेवलपर जाँचें।",
            "kn": "Google ನ ಅಧಿಕೃತ Android ಆ್ಯಪ್ ಸ್ಟೋರ್. ಸ್ಥಾಪಿಸುವ ಮೊದಲು ಡೆವಲಪರ್ ಪರಿಶೀಲಿಸಿ.",
        },
        "app_url": "https://play.google.com/store/apps",
        "website_url": "https://play.google.com/store/apps",
        "play_store_url": None,
        "android_package": "com.android.vending",
    },
    "whatsapp": {
        "name": "WhatsApp",
        "kind": "application",
        "icon": "✉",
        "description": {
            "en": "Official messaging, photo sharing, and voice and video calls.",
            "hi": "आधिकारिक संदेश, फ़ोटो साझा करने और वॉइस व वीडियो कॉल का ऐप।",
            "kn": "ಅಧಿಕೃತ ಸಂದೇಶ, ಫೋಟೋ ಹಂಚಿಕೆ ಮತ್ತು ಧ್ವನಿ ಹಾಗೂ ವೀಡಿಯೊ ಕರೆಗಳ ಆ್ಯಪ್.",
        },
        "app_url": "https://wa.me/",
        "website_url": "https://www.whatsapp.com/",
        "play_store_url": "https://play.google.com/store/apps/details?id=com.whatsapp",
        "android_package": "com.whatsapp",
    },
    "chrome": {
        "name": "Google Chrome",
        "kind": "application",
        "icon": "◎",
        "description": {
            "en": "Google's official web browser for opening and checking websites.",
            "hi": "वेबसाइट खोलने और जाँचने के लिए Google का आधिकारिक वेब ब्राउज़र।",
            "kn": "ವೆಬ್‌ಸೈಟ್ ತೆರೆಯಲು ಮತ್ತು ಪರಿಶೀಲಿಸಲು Google ನ ಅಧಿಕೃತ ಬ್ರೌಸರ್.",
        },
        "app_url": "https://www.google.com/chrome/",
        "website_url": "https://www.google.com/chrome/",
        "play_store_url": "https://play.google.com/store/apps/details?id=com.android.chrome",
        "android_package": "com.android.chrome",
    },
    "bhim": {
        "name": "BHIM",
        "kind": "application",
        "icon": "₹",
        "description": {
            "en": "NPCI's official UPI app. Practise only; this lesson does not make payments.",
            "hi": "NPCI का आधिकारिक UPI ऐप। केवल अभ्यास करें; इस पाठ में भुगतान नहीं होता।",
            "kn": "NPCI ಯ ಅಧಿಕೃತ UPI ಆ್ಯಪ್. ಅಭ್ಯಾಸ ಮಾತ್ರ; ಈ ಪಾಠದಲ್ಲಿ ಪಾವತಿ ನಡೆಯುವುದಿಲ್ಲ.",
        },
        "app_url": "https://bhimap.onelink.me/N14i/jlsf4rbl",
        "website_url": "https://www.bhimupi.org.in/",
        "play_store_url": "https://play.google.com/store/apps/details?id=in.org.npci.upiapp",
        "android_package": "in.org.npci.upiapp",
    },
    "google_pay": {
        "name": "Google Pay",
        "kind": "application",
        "icon": "G",
        "description": {
            "en": "Google's UPI payment app. Never share your UPI PIN.",
            "hi": "Google का UPI भुगतान ऐप। अपना UPI PIN कभी साझा न करें।",
            "kn": "Google ನ UPI ಪಾವತಿ ಆ್ಯಪ್. ನಿಮ್ಮ UPI PIN ಅನ್ನು ಎಂದಿಗೂ ಹಂಚಿಕೊಳ್ಳಬೇಡಿ.",
        },
        "app_url": "https://pay.google.com/",
        "website_url": "https://pay.google.com/",
        "play_store_url": "https://play.google.com/store/apps/details?id=com.google.android.apps.nbu.paisa.user",
        "android_package": "com.google.android.apps.nbu.paisa.user",
    },
    "phonepe": {
        "name": "PhonePe",
        "kind": "application",
        "icon": "P",
        "description": {
            "en": "PhonePe's official UPI app. Never share your UPI PIN.",
            "hi": "PhonePe का आधिकारिक UPI ऐप। अपना UPI PIN कभी साझा न करें।",
            "kn": "PhonePe ಯ ಅಧಿಕೃತ UPI ಆ್ಯಪ್. ನಿಮ್ಮ UPI PIN ಅನ್ನು ಎಂದಿಗೂ ಹಂಚಿಕೊಳ್ಳಬೇಡಿ.",
        },
        "app_url": "https://www.phonepe.com/",
        "website_url": "https://www.phonepe.com/",
        "play_store_url": "https://play.google.com/store/apps/details?id=com.phonepe.app",
        "android_package": "com.phonepe.app",
    },
    "digilocker": {
        "name": "DigiLocker",
        "kind": "application",
        "icon": "▣",
        "description": {
            "en": "Government of India's official document wallet.",
            "hi": "भारत सरकार का आधिकारिक डिजिटल दस्तावेज़ वॉलेट।",
            "kn": "ಭಾರತ ಸರ್ಕಾರದ ಅಧಿಕೃತ ಡಿಜಿಟಲ್ ದಾಖಲೆಗಳ ವಾಲೆಟ್.",
        },
        "app_url": "https://www.digilocker.gov.in/",
        "website_url": "https://www.digilocker.gov.in/",
        "play_store_url": "https://play.google.com/store/apps/details?id=com.digilocker.android",
        "android_package": "com.digilocker.android",
    },
    "umang": {
        "name": "UMANG",
        "kind": "application",
        "icon": "▦",
        "description": {
            "en": "The Government of India's official unified services app.",
            "hi": "भारत सरकार का आधिकारिक एकीकृत सेवा ऐप।",
            "kn": "ಭಾರತ ಸರ್ಕಾರದ ಅಧಿಕೃತ ಏಕೀಕೃತ ಸೇವೆಗಳ ಆ್ಯಪ್.",
        },
        "app_url": "https://web.umang.gov.in/",
        "website_url": "https://web.umang.gov.in/",
        "play_store_url": "https://play.google.com/store/apps/details?id=in.gov.umang.negd.g2c",
        "android_package": "in.gov.umang.negd.g2c",
    },
    "meet": {
        "name": "Google Meet",
        "kind": "website",
        "icon": "◉",
        "description": {
            "en": "Google's official website for joining or starting a video meeting.",
            "hi": "वीडियो मीटिंग में शामिल होने या शुरू करने के लिए Google की आधिकारिक वेबसाइट।",
            "kn": "ವೀಡಿಯೊ ಸಭೆಗೆ ಸೇರಲು ಅಥವಾ ಪ್ರಾರಂಭಿಸಲು Google ನ ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್.",
        },
        "app_url": "https://meet.google.com/",
        "website_url": "https://meet.google.com/",
        "play_store_url": None,
        "android_package": None,
    },
}


def lesson_resources(
    course_slug: str, lesson_slug: str, locale: LearningLocale
) -> list[dict[str, str | None]]:
    """Return only the curated resources associated with a specific lesson."""
    resources = []
    for resource_id in _RESOURCES.get((course_slug, lesson_slug), ()):
        resource = _CATALOGUE[resource_id]
        resources.append(
            {
                "name": resource["name"],
                "kind": resource["kind"],
                "icon": resource["icon"],
                "description": resource["description"][locale],
                "app_url": resource["app_url"],
                "website_url": resource["website_url"],
                "play_store_url": resource["play_store_url"],
                "android_package": resource["android_package"],
            }
        )
    return resources


__all__ = ["lesson_resources"]
