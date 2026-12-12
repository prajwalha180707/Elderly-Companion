"""Publish the first localized digital-literacy catalogue.

Revision ID: 0010_published_learning_catalogue
Revises: 0009_service_translations
"""

from collections.abc import Sequence
from uuid import NAMESPACE_URL, UUID, uuid5

import sqlalchemy as sa
from alembic import op

revision: str = "0010_published_learning_catalogue"
down_revision: str | None = "0009_service_translations"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

LOCALES = ("en", "hi", "kn")

CATEGORIES = [
    (
        "smartphone-basics",
        1,
        ("Smartphone Basics", "स्मार्टफ़ोन की बुनियादी बातें", "ಸ್ಮಾರ್ಟ್‌ಫೋನ್‌ನ ಮೂಲಭೂತಗಳು"),
        (
            "Learn buttons, calls, contacts, Wi-Fi, camera and useful settings.",
            "बटन, कॉल, संपर्क, वाई-फ़ाई, कैमरा और उपयोगी सेटिंग सीखें।",
            "ಬಟನ್‌ಗಳು, ಕರೆಗಳು, ಸಂಪರ್ಕಗಳು, ವೈ-ಫೈ, ಕ್ಯಾಮೆರಾ ಮತ್ತು ಉಪಯುಕ್ತ ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ಕಲಿಯಿರಿ.",
        ),
    ),
    (
        "whatsapp-communication",
        2,
        ("WhatsApp and Communication", "WhatsApp और बातचीत", "WhatsApp ಮತ್ತು ಸಂವಹನ"),
        (
            "Learn messages, photos, voice notes, calls and privacy controls.",
            "संदेश, फ़ोटो, वॉइस नोट, कॉल और गोपनीयता नियंत्रण सीखें।",
            "ಸಂದೇಶಗಳು, ಫೋಟೋಗಳು, ಧ್ವನಿ ಸಂದೇಶಗಳು, ಕರೆಗಳು ಮತ್ತು ಗೌಪ್ಯತೆ ನಿಯಂತ್ರಣಗಳನ್ನು ಕಲಿಯಿರಿ.",
        ),
    ),
    (
        "internet-browsing",
        3,
        ("Internet and Browsing", "इंटरनेट और ब्राउज़िंग", "ಇಂಟರ್ನೆಟ್ ಮತ್ತು ಬ್ರೌಸಿಂಗ್"),
        (
            "Open websites carefully and find information without rushing.",
            "वेबसाइट सावधानी से खोलें और बिना जल्दबाज़ी जानकारी खोजें।",
            "ವೆಬ್‌ಸೈಟ್‌ಗಳನ್ನು ಎಚ್ಚರಿಕೆಯಿಂದ ತೆರೆಯಿರಿ ಮತ್ತು ಆತುರವಿಲ್ಲದೆ ಮಾಹಿತಿ ಹುಡುಕಿ.",
        ),
    ),
    (
        "online-safety",
        4,
        ("Online Safety and Cybersecurity", "ऑनलाइन सुरक्षा और साइबर बचाव", "ಆನ್‌ಲೈನ್ ಸುರಕ್ಷತೆ ಮತ್ತು ಸೈಬರ್ ಭದ್ರತೆ"),
        (
            "Recognize suspicious calls, messages, links and requests for private details.",
            "संदिग्ध कॉल, संदेश, लिंक और निजी जानकारी माँगने की कोशिश पहचानें।",
            "ಸಂದೇಹಾಸ್ಪದ ಕರೆಗಳು, ಸಂದೇಶಗಳು, ಲಿಂಕ್‌ಗಳು ಮತ್ತು ಖಾಸಗಿ ವಿವರಗಳ ಬೇಡಿಕೆಗಳನ್ನು ಗುರುತಿಸಿ.",
        ),
    ),
    (
        "digital-payments",
        5,
        ("Digital Payments and UPI", "डिजिटल भुगतान और UPI", "ಡಿಜಿಟಲ್ ಪಾವತಿ ಮತ್ತು UPI"),
        (
            "Understand UPI and practise safe checks. Lessons never make a real payment.",
            "UPI समझें और सुरक्षित जाँच का अभ्यास करें। पाठ में असली भुगतान नहीं होता।",
            "UPI ತಿಳಿದುಕೊಂಡು ಸುರಕ್ಷಿತ ಪರಿಶೀಲನೆ ಅಭ್ಯಾಸ ಮಾಡಿ. ಪಾಠಗಳಲ್ಲಿ ನಿಜವಾದ ಪಾವತಿ ನಡೆಯುವುದಿಲ್ಲ.",
        ),
    ),
    (
        "banking-awareness",
        6,
        ("Banking Awareness", "बैंकिंग जागरूकता", "ಬ್ಯಾಂಕಿಂಗ್ ಅರಿವು"),
        (
            "Build safe habits for bank calls, accounts and payment messages.",
            "बैंक कॉल, खाते और भुगतान संदेशों के लिए सुरक्षित आदतें अपनाएँ।",
            "ಬ್ಯಾಂಕ್ ಕರೆಗಳು, ಖಾತೆಗಳು ಮತ್ತು ಪಾವತಿ ಸಂದೇಶಗಳಿಗಾಗಿ ಸುರಕ್ಷಿತ ಅಭ್ಯಾಸಗಳನ್ನು ಬೆಳೆಸಿಕೊಳ್ಳಿ.",
        ),
    ),
    (
        "government-services",
        7,
        ("Government Digital Services", "सरकारी डिजिटल सेवाएँ", "ಸರ್ಕಾರಿ ಡಿಜಿಟಲ್ ಸೇವೆಗಳು"),
        (
            "Learn how to approach DigiLocker, UMANG and government websites safely.",
            "DigiLocker, UMANG और सरकारी वेबसाइट सुरक्षित रूप से इस्तेमाल करना सीखें।",
            "DigiLocker, UMANG ಮತ್ತು ಸರ್ಕಾರಿ ವೆಬ್‌ಸೈಟ್‌ಗಳನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಬಳಸುವುದನ್ನು ಕಲಿಯಿರಿ.",
        ),
    ),
    (
        "video-calling-social-media",
        8,
        ("Video Calling and Social Media", "वीडियो कॉल और सोशल मीडिया", "ವೀಡಿಯೊ ಕರೆ ಮತ್ತು ಸಾಮಾಜಿಕ ಮಾಧ್ಯಮ"),
        (
            "Practise joining calls and sharing thoughtfully with people you know.",
            "कॉल में जुड़ने और परिचित लोगों के साथ सोच-समझकर साझा करने का अभ्यास करें।",
            "ಕರೆಗಳಿಗೆ ಸೇರುವುದು ಮತ್ತು ಪರಿಚಿತ ಜನರೊಂದಿಗೆ ಯೋಚಿಸಿ ಹಂಚಿಕೊಳ್ಳುವುದನ್ನು ಅಭ್ಯಾಸ ಮಾಡಿ.",
        ),
    ),
]

# Each lesson stores an explanation, clear steps and a practical example in all
# supported languages. The content is authored for this product, not sample
# learner records or simulated financial information.
COURSES = [
    {
        "slug": "smartphone-basics",
        "category": "smartphone-basics",
        "title": ("Smartphone Basics", "स्मार्टफ़ोन की बुनियादी बातें", "ಸ್ಮಾರ್ಟ್‌ಫೋನ್‌ನ ಮೂಲಭೂತಗಳು"),
        "description": (
            "Learn the everyday phone tasks one calm step at a time.",
            "रोज़मर्रा के फ़ोन काम एक-एक आसान कदम में सीखें।",
            "ದಿನನಿತ್ಯದ ಫೋನ್ ಕೆಲಸಗಳನ್ನು ಒಂದೊಂದೇ ಸುಲಭ ಹಂತದಲ್ಲಿ ಕಲಿಯಿರಿ.",
        ),
        "lessons": [
            (
                "buttons-and-screen",
                ("Know your phone buttons and screen", "फ़ोन के बटन और स्क्रीन पहचानें", "ಫೋನ್ ಬಟನ್‌ಗಳು ಮತ್ತು ಪರದೆಯನ್ನು ತಿಳಿಯಿರಿ"),
                ("Find the power and volume buttons and learn what the screen shows.", "पावर और आवाज़ के बटन तथा स्क्रीन की जानकारी पहचानें।", "ಪವರ್ ಮತ್ತು ಧ್ವನಿ ಬಟನ್‌ಗಳನ್ನು ಹಾಗೂ ಪರದೆಯ ಮಾಹಿತಿಯನ್ನು ಗುರುತಿಸಿ."),
                (
                    "In simple words, the power button wakes or locks the phone, while volume buttons change sound.\n\nSteps:\n1. Look along the sides of the phone for the power and volume buttons.\n2. Press the power button briefly to wake the screen; press it again to lock it.\n3. Swipe gently to move between screens. Use the Back button or gesture to return.\n\nExample: If the screen goes dark, press the power button once. Do not hold it unless you are following the phone maker's instructions.",
                    "आसान भाषा में, पावर बटन फ़ोन की स्क्रीन जगाता या लॉक करता है और आवाज़ के बटन ध्वनि बदलते हैं।\n\nकदम:\n1. फ़ोन के किनारे पावर और आवाज़ के बटन देखें।\n2. स्क्रीन जगाने के लिए पावर बटन एक बार दबाएँ; लॉक करने के लिए फिर दबाएँ।\n3. स्क्रीन बदलने के लिए धीरे से स्वाइप करें। वापस जाने के लिए Back बटन या तय तरीका इस्तेमाल करें।\n\nउदाहरण: स्क्रीन बंद हो जाए तो पावर बटन एक बार दबाएँ। फ़ोन बनाने वाली कंपनी के निर्देश के बिना बटन दबाकर न रखें।",
                    "ಸರಳವಾಗಿ ಹೇಳುವುದಾದರೆ, ಪವರ್ ಬಟನ್ ಪರದೆಯನ್ನು ಎಚ್ಚರಿಸುತ್ತದೆ ಅಥವಾ ಲಾಕ್ ಮಾಡುತ್ತದೆ; ಧ್ವನಿ ಬಟನ್‌ಗಳು ಧ್ವನಿಯನ್ನು ಬದಲಿಸುತ್ತವೆ.\n\nಹಂತಗಳು:\n1. ಫೋನ್‌ನ ಬದಿಗಳಲ್ಲಿ ಪವರ್ ಮತ್ತು ಧ್ವನಿ ಬಟನ್‌ಗಳನ್ನು ನೋಡಿ.\n2. ಪರದೆ ಎಚ್ಚರಿಸಲು ಪವರ್ ಬಟನ್ ಒಮ್ಮೆ ಒತ್ತಿ; ಲಾಕ್ ಮಾಡಲು ಮತ್ತೆ ಒತ್ತಿ.\n3. ಪರದೆಗಳ ನಡುವೆ ಹೋಗಲು ನಿಧಾನವಾಗಿ ಸ್ವೈಪ್ ಮಾಡಿ. ಹಿಂದಿರುಗಲು Back ಬಟನ್ ಅಥವಾ ಸೂಚನೆಯನ್ನು ಬಳಸಿ.\n\nಉದಾಹರಣೆ: ಪರದೆ ಆರಿದರೆ ಪವರ್ ಬಟನ್ ಒಮ್ಮೆ ಒತ್ತಿ. ತಯಾರಕರ ಸೂಚನೆ ಇಲ್ಲದೆ ಬಟನ್ ಒತ್ತಿಹಿಡಿಯಬೇಡಿ.",
                ),
                5,
            ),
            (
                "make-and-answer-calls",
                ("Make and receive calls", "कॉल करें और कॉल उठाएँ", "ಕರೆ ಮಾಡಿ ಮತ್ತು ಸ್ವೀಕರಿಸಿ"),
                ("Open the phone app, check the number and answer only when ready.", "फ़ोन ऐप खोलें, नंबर जाँचें और तैयार होने पर ही कॉल उठाएँ।", "ಫೋನ್ ಆ್ಯಪ್ ತೆರೆಯಿರಿ, ಸಂಖ್ಯೆಯನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಸಿದ್ಧವಾಗಿದ್ದಾಗ ಮಾತ್ರ ಕರೆ ಸ್ವೀಕರಿಸಿ."),
                (
                    "A phone call lets you speak to another person. You choose whether to answer.\n\nSteps:\n1. To call, open Phone, enter or choose a number, check it, then tap Call.\n2. To answer, use the on-screen answer control. To end, tap the red end-call control.\n3. If an unknown caller asks for an OTP, UPI PIN or password, do not share it. End the call.\n\nExample: Call a trusted family member after checking their saved name and number.",
                    "फ़ोन कॉल से आप किसी व्यक्ति से बात कर सकते हैं। कॉल उठाना आपका निर्णय है।\n\nकदम:\n1. कॉल करने के लिए Phone ऐप खोलें, नंबर लिखें या चुनें, उसे जाँचें और Call दबाएँ।\n2. कॉल उठाने के लिए स्क्रीन का answer बटन इस्तेमाल करें। समाप्त करने के लिए लाल end-call बटन दबाएँ।\n3. अनजान कॉल करने वाला OTP, UPI PIN या पासवर्ड माँगे तो न बताएँ। कॉल काट दें।\n\nउदाहरण: सहेजे हुए नाम और नंबर को जाँचकर भरोसेमंद परिवार सदस्य को कॉल करें।",
                    "ಫೋನ್ ಕರೆ ಮೂಲಕ ಮತ್ತೊಬ್ಬರೊಂದಿಗೆ ಮಾತನಾಡಬಹುದು. ಕರೆ ಸ್ವೀಕರಿಸುವುದೇ ನಿಮ್ಮ ನಿರ್ಧಾರ.\n\nಹಂತಗಳು:\n1. ಕರೆ ಮಾಡಲು Phone ಆ್ಯಪ್ ತೆರೆಯಿರಿ, ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ ಅಥವಾ ಆಯ್ಕೆಮಾಡಿ, ಪರಿಶೀಲಿಸಿ Call ಒತ್ತಿ.\n2. ಕರೆ ಸ್ವೀಕರಿಸಲು ಪರದೆಯ answer ನಿಯಂತ್ರಣ ಬಳಸಿ. ಮುಗಿಸಲು ಕೆಂಪು end-call ನಿಯಂತ್ರಣ ಒತ್ತಿ.\n3. ಅಪರಿಚಿತರು OTP, UPI PIN ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ಕೇಳಿದರೆ ಹಂಚಿಕೊಳ್ಳಬೇಡಿ. ಕರೆ ಮುಗಿಸಿ.\n\nಉದಾಹರಣೆ: ಉಳಿಸಿದ ಹೆಸರು ಮತ್ತು ಸಂಖ್ಯೆಯನ್ನು ಪರಿಶೀಲಿಸಿ ನಂಬಿಕೆಯ ಕುಟುಂಬ ಸದಸ್ಯರಿಗೆ ಕರೆ ಮಾಡಿ.",
                ),
                5,
            ),
            (
                "save-a-contact",
                ("Save a contact", "संपर्क सहेजें", "ಸಂಪರ್ಕವನ್ನು ಉಳಿಸಿ"),
                ("Store a person's name with the correct phone number.", "व्यक्ति का नाम सही फ़ोन नंबर के साथ सहेजें।", "ವ್ಯಕ್ತಿಯ ಹೆಸರನ್ನು ಸರಿಯಾದ ಫೋನ್ ಸಂಖ್ಯೆಯೊಂದಿಗೆ ಉಳಿಸಿ."),
                (
                    "A saved contact helps you find a number again. Add only details you have permission to store.\n\nSteps:\n1. Open Contacts and choose Add contact.\n2. Type the person's name and phone number, including the country code for an international number.\n3. Check every digit, then choose Save.\n\nExample: Ask the person to confirm their number before saving it. Never add an OTP or password as a contact note.",
                    "सहेजा हुआ संपर्क नंबर फिर ढूँढने में मदद करता है। केवल वही जानकारी रखें जिसे सहेजने की अनुमति हो।\n\nकदम:\n1. Contacts खोलें और Add contact चुनें।\n2. व्यक्ति का नाम और फ़ोन नंबर लिखें। दूसरे देश का नंबर हो तो देश कोड भी लिखें।\n3. हर अंक जाँचें और Save चुनें।\n\nउदाहरण: नंबर सहेजने से पहले व्यक्ति से पुष्टि करें। OTP या पासवर्ड को संपर्क की टिप्पणी में न लिखें।",
                    "ಉಳಿಸಿದ ಸಂಪರ್ಕವು ಸಂಖ್ಯೆಯನ್ನು ಮತ್ತೆ ಹುಡುಕಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ. ಉಳಿಸಲು ಅನುಮತಿ ಇರುವ ವಿವರಗಳನ್ನು ಮಾತ್ರ ಸೇರಿಸಿ.\n\nಹಂತಗಳು:\n1. Contacts ತೆರೆಯಿರಿ ಮತ್ತು Add contact ಆಯ್ಕೆಮಾಡಿ.\n2. ವ್ಯಕ್ತಿಯ ಹೆಸರು ಮತ್ತು ಫೋನ್ ಸಂಖ್ಯೆಯನ್ನು ಬರೆಯಿರಿ. ಬೇರೆ ದೇಶದ ಸಂಖ್ಯೆಗೆ ದೇಶ ಕೋಡ್ ಸೇರಿಸಿ.\n3. ಪ್ರತಿಯೊಂದು ಅಂಕಿಯನ್ನು ಪರಿಶೀಲಿಸಿ Save ಆಯ್ಕೆಮಾಡಿ.\n\nಉದಾಹರಣೆ: ಉಳಿಸುವ ಮೊದಲು ವ್ಯಕ್ತಿಯಿಂದ ಸಂಖ್ಯೆಯನ್ನು ದೃಢೀಕರಿಸಿ. OTP ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ಅನ್ನು ಸಂಪರ್ಕದ ಟಿಪ್ಪಣಿಯಲ್ಲಿ ಬರೆಯಬೇಡಿ.",
                ),
                5,
            ),
            (
                "connect-to-wifi",
                ("Connect to Wi-Fi", "वाई-फ़ाई से जुड़ें", "ವೈ-ಫೈಗೆ ಸಂಪರ್ಕಿಸಿ"),
                ("Choose a network you trust and check its name before joining.", "भरोसेमंद नेटवर्क चुनें और जुड़ने से पहले उसका नाम जाँचें।", "ನಂಬಿಕೆಯ ನೆಟ್‌ವರ್ಕ್ ಆಯ್ಕೆಮಾಡಿ ಮತ್ತು ಸೇರುವ ಮೊದಲು ಅದರ ಹೆಸರನ್ನು ಪರಿಶೀಲಿಸಿ."),
                (
                    "Wi-Fi connects your phone to the internet through a nearby router.\n\nSteps:\n1. Open Settings and choose Wi-Fi or Network.\n2. Select the network name given by your home or service provider.\n3. Enter its password only if you know it, then check that the Wi-Fi symbol appears.\n\nExample: Ask the home owner to confirm the exact network name. Avoid entering bank details on public Wi-Fi.",
                    "वाई-फ़ाई पास के राउटर से फ़ोन को इंटरनेट से जोड़ता है।\n\nकदम:\n1. Settings खोलें और Wi-Fi या Network चुनें।\n2. घर या सेवा देने वाले व्यक्ति का बताया नेटवर्क नाम चुनें।\n3. पासवर्ड तभी लिखें जब आपको मालूम हो। फिर वाई-फ़ाई का निशान देखें।\n\nउदाहरण: घर के सदस्य से सही नेटवर्क नाम पूछें। सार्वजनिक वाई-फ़ाई पर बैंक की जानकारी न भरें।",
                    "ವೈ-ಫೈ ಹತ್ತಿರದ ರೌಟರ್ ಮೂಲಕ ಫೋನ್ ಅನ್ನು ಇಂಟರ್ನೆಟ್‌ಗೆ ಸಂಪರ್ಕಿಸುತ್ತದೆ.\n\nಹಂತಗಳು:\n1. Settings ತೆರೆಯಿರಿ ಮತ್ತು Wi-Fi ಅಥವಾ Network ಆಯ್ಕೆಮಾಡಿ.\n2. ಮನೆ ಅಥವಾ ಸೇವಾ ಪೂರೈಕೆದಾರರು ತಿಳಿಸಿದ ನೆಟ್‌ವರ್ಕ್ ಹೆಸರನ್ನು ಆಯ್ಕೆಮಾಡಿ.\n3. ತಿಳಿದಿದ್ದರೆ ಮಾತ್ರ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ; ನಂತರ ವೈ-ಫೈ ಗುರುತು ಕಾಣುತ್ತಿದೆಯೇ ನೋಡಿ.\n\nಉದಾಹರಣೆ: ಸರಿಯಾದ ನೆಟ್‌ವರ್ಕ್ ಹೆಸರನ್ನು ಮನೆಯವರಿಂದ ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ. ಸಾರ್ವಜನಿಕ ವೈ-ಫೈನಲ್ಲಿ ಬ್ಯಾಂಕ್ ವಿವರಗಳನ್ನು ನಮೂದಿಸಬೇಡಿ.",
                ),
                5,
            ),
            (
                "use-the-camera",
                ("Use the camera", "कैमरा इस्तेमाल करें", "ಕ್ಯಾಮೆರಾ ಬಳಸಿ"),
                ("Take a photo and review it before sharing.", "फ़ोटो लें और साझा करने से पहले उसे देखें।", "ಫೋಟೋ ತೆಗೆದು ಹಂಚುವ ಮೊದಲು ಪರಿಶೀಲಿಸಿ."),
                (
                    "The camera saves pictures on your phone. A photo is not shared until you choose to send it.\n\nSteps:\n1. Open Camera and allow camera access only if the app needs it.\n2. Point at the subject and tap the round shutter button.\n3. Open the preview and decide whether to keep or delete the picture.\n\nExample: Take a picture of a plant, review it in Photos, and share it only with someone you choose.",
                    "कैमरा फ़ोन में तस्वीरें सहेजता है। जब तक आप भेजने का विकल्प न चुनें, फ़ोटो साझा नहीं होती।\n\nकदम:\n1. Camera खोलें। ऐप को ज़रूरत हो तभी कैमरा अनुमति दें।\n2. कैमरा विषय की ओर रखें और गोल बटन दबाएँ।\n3. तस्वीर देखें और तय करें कि रखनी है या हटानी है।\n\nउदाहरण: पौधे की तस्वीर लें, Photos में देखें और केवल चुने हुए व्यक्ति के साथ साझा करें।",
                    "ಕ್ಯಾಮೆರಾ ಚಿತ್ರಗಳನ್ನು ಫೋನ್‌ನಲ್ಲಿ ಉಳಿಸುತ್ತದೆ. ನೀವು ಕಳುಹಿಸಲು ಆಯ್ಕೆಮಾಡುವವರೆಗೆ ಫೋಟೋ ಹಂಚಿಕೆಯಾಗುವುದಿಲ್ಲ.\n\nಹಂತಗಳು:\n1. Camera ತೆರೆಯಿರಿ. ಆ್ಯಪ್‌ಗೆ ಅಗತ್ಯವಿದ್ದಾಗ ಮಾತ್ರ ಕ್ಯಾಮೆರಾ ಅನುಮತಿ ನೀಡಿ.\n2. ವಿಷಯದ ಕಡೆ ಕ್ಯಾಮೆರಾ ಹಿಡಿದು ಸುತ್ತಿನ ಬಟನ್ ಒತ್ತಿ.\n3. ಪೂರ್ವವೀಕ್ಷಣೆಯಲ್ಲಿ ನೋಡಿ, ಚಿತ್ರ ಉಳಿಸಬೇಕೇ ಅಳಿಸಬೇಕೇ ನಿರ್ಧರಿಸಿ.\n\nಉದಾಹರಣೆ: ಗಿಡದ ಚಿತ್ರ ತೆಗೆದು Photos ನಲ್ಲಿ ಪರಿಶೀಲಿಸಿ, ನೀವು ಆಯ್ಕೆ ಮಾಡಿದ ವ್ಯಕ್ತಿಗೆ ಮಾತ್ರ ಹಂಚಿಕೊಳ್ಳಿ.",
                ),
                5,
            ),
            (
                "adjust-text-and-brightness",
                ("Adjust text size and brightness", "अक्षर और चमक बदलें", "ಅಕ್ಷರದ ಗಾತ್ರ ಮತ್ತು ಹೊಳಪು ಬದಲಿಸಿ"),
                ("Make the screen easier to read without changing your account.", "खाता बदले बिना स्क्रीन पढ़ने में आसान बनाएँ।", "ಖಾತೆಯನ್ನು ಬದಲಿಸದೆ ಪರದೆಯನ್ನು ಓದಲು ಸುಲಭಗೊಳಿಸಿ."),
                (
                    "Text size changes how large words look. Brightness changes how bright the screen is.\n\nSteps:\n1. Open Settings and look for Display or Accessibility.\n2. Increase text size a little and check whether menus are easier to read.\n3. Adjust brightness with the slider; lower it in a dark room and raise it in sunlight.\n\nExample: If a message is hard to read, increase text size instead of sharing your screen with a stranger.",
                    "अक्षर का आकार शब्दों को बड़ा दिखाता है। चमक स्क्रीन की रोशनी बदलती है।\n\nकदम:\n1. Settings खोलें और Display या Accessibility खोजें।\n2. अक्षर थोड़ा बड़ा करें और देखें कि मेनू पढ़ना आसान हुआ या नहीं।\n3. स्लाइडर से चमक बदलें; अँधेरे कमरे में कम और धूप में अधिक करें।\n\nउदाहरण: संदेश पढ़ना कठिन हो तो किसी अनजान व्यक्ति को स्क्रीन दिखाने के बजाय अक्षर बड़ा करें।",
                    "ಅಕ್ಷರದ ಗಾತ್ರವು ಪದಗಳನ್ನು ದೊಡ್ಡದಾಗಿ ತೋರಿಸುತ್ತದೆ. ಹೊಳಪು ಪರದೆಯ ಬೆಳಕನ್ನು ಬದಲಿಸುತ್ತದೆ.\n\nಹಂತಗಳು:\n1. Settings ತೆರೆಯಿರಿ ಮತ್ತು Display ಅಥವಾ Accessibility ಹುಡುಕಿ.\n2. ಅಕ್ಷರವನ್ನು ಸ್ವಲ್ಪ ದೊಡ್ಡದು ಮಾಡಿ ಮೆನು ಓದಲು ಸುಲಭವಾಯಿತೇ ನೋಡಿ.\n3. ಸ್ಲೈಡರ್ ಮೂಲಕ ಹೊಳಪು ಬದಲಿಸಿ; ಕತ್ತಲೆ ಕೋಣೆಯಲ್ಲಿ ಕಡಿಮೆ, ಬಿಸಿಲಿನಲ್ಲಿ ಹೆಚ್ಚು ಮಾಡಿ.\n\nಉದಾಹರಣೆ: ಸಂದೇಶ ಓದಲು ಕಷ್ಟವಾದರೆ ಅಪರಿಚಿತರಿಗೆ ಪರದೆ ತೋರಿಸುವ ಬದಲು ಅಕ್ಷರ ದೊಡ್ಡದು ಮಾಡಿ.",
                ),
                5,
            ),
        ],
    },
    {
        "slug": "whatsapp-mastery",
        "category": "whatsapp-communication",
        "title": ("WhatsApp Mastery", "WhatsApp का उपयोग", "WhatsApp ಬಳಕೆ"),
        "description": (
            "Learn common WhatsApp actions and keep conversations private.",
            "WhatsApp के आम काम सीखें और बातचीत निजी रखें।",
            "ಸಾಮಾನ್ಯ WhatsApp ಕೆಲಸಗಳನ್ನು ಕಲಿತು ಸಂಭಾಷಣೆಗಳನ್ನು ಖಾಸಗಿಯಾಗಿ ಇರಿಸಿ.",
        ),
        "lessons": [
            (
                "install-and-open-whatsapp",
                ("Install and open WhatsApp safely", "WhatsApp सुरक्षित रूप से इंस्टॉल करें", "WhatsApp ಅನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಸ್ಥಾಪಿಸಿ"),
                ("Use the official app store and check the publisher.", "आधिकारिक ऐप स्टोर इस्तेमाल करें और प्रकाशक जाँचें।", "ಅಧಿಕೃತ ಆ್ಯಪ್ ಸ್ಟೋರ್ ಬಳಸಿ ಮತ್ತು ಪ್ರಕಾಶಕರನ್ನು ಪರಿಶೀಲಿಸಿ."),
                (
                    "Use the official app store on your phone. Avoid installation files sent by strangers.\n\nSteps:\n1. Open the app store already on your phone.\n2. Search for WhatsApp and check that the publisher is WhatsApp LLC.\n3. Choose Install, then open the app and follow its on-screen setup.\n\nExample: If a message offers a special WhatsApp download, do not tap it. Find the app through the official store instead.",
                    "फ़ोन के आधिकारिक ऐप स्टोर का उपयोग करें। अनजान लोगों की भेजी इंस्टॉलेशन फ़ाइल न खोलें।\n\nकदम:\n1. फ़ोन में मौजूद ऐप स्टोर खोलें।\n2. WhatsApp खोजें और देखें कि प्रकाशक WhatsApp LLC है।\n3. Install चुनें, फिर ऐप खोलकर स्क्रीन के निर्देश मानें।\n\nउदाहरण: संदेश में खास WhatsApp डाउनलोड लिंक मिले तो न खोलें। आधिकारिक स्टोर में ऐप खोजें।",
                    "ಫೋನ್‌ನ ಅಧಿಕೃತ ಆ್ಯಪ್ ಸ್ಟೋರ್ ಬಳಸಿ. ಅಪರಿಚಿತರು ಕಳುಹಿಸಿದ ಸ್ಥಾಪನಾ ಫೈಲ್ ತೆರೆಯಬೇಡಿ.\n\nಹಂತಗಳು:\n1. ಫೋನ್‌ನಲ್ಲಿರುವ ಆ್ಯಪ್ ಸ್ಟೋರ್ ತೆರೆಯಿರಿ.\n2. WhatsApp ಹುಡುಕಿ ಮತ್ತು ಪ್ರಕಾಶಕರು WhatsApp LLC ಎಂದು ಪರಿಶೀಲಿಸಿ.\n3. Install ಆಯ್ಕೆಮಾಡಿ, ಆ್ಯಪ್ ತೆರೆಯಿರಿ ಮತ್ತು ಪರದೆಯ ಸೂಚನೆಗಳನ್ನು ಅನುಸರಿಸಿ.\n\nಉದಾಹರಣೆ: ಸಂದೇಶದಲ್ಲಿ ವಿಶೇಷ WhatsApp ಡೌನ್‌ಲೋಡ್ ಲಿಂಕ್ ಬಂದರೆ ತೆರೆಯಬೇಡಿ. ಅಧಿಕೃತ ಸ್ಟೋರ್‌ನಲ್ಲಿ ಆ್ಯಪ್ ಹುಡುಕಿ.",
                ),
                6,
            ),
            (
                "save-whatsapp-contact",
                ("Save a contact for WhatsApp", "WhatsApp के लिए संपर्क सहेजें", "WhatsApp ಗಾಗಿ ಸಂಪರ್ಕ ಉಳಿಸಿ"),
                ("A contact must have the right number before you start a chat.", "चैट शुरू करने से पहले संपर्क का सही नंबर होना चाहिए।", "ಚಾಟ್ ಆರಂಭಿಸುವ ಮೊದಲು ಸಂಪರ್ಕದ ಸರಿಯಾದ ಸಂಖ್ಯೆ ಇರಬೇಕು."),
                (
                    "WhatsApp finds people using phone numbers in your contacts.\n\nSteps:\n1. Save the person's number in the phone's Contacts app, including its country code.\n2. Open WhatsApp and choose New chat.\n3. Find the saved name and check it before opening the conversation.\n\nExample: Ask your relative whether the number ending in 3210 is theirs before sending a message.",
                    "WhatsApp आपके संपर्कों में दिए फ़ोन नंबर से लोगों को ढूँढता है।\n\nकदम:\n1. व्यक्ति का नंबर देश कोड सहित फ़ोन के Contacts में सहेजें।\n2. WhatsApp खोलें और New chat चुनें।\n3. सहेजा नाम ढूँढें और बातचीत खोलने से पहले जाँचें।\n\nउदाहरण: संदेश भेजने से पहले रिश्तेदार से पूछें कि 3210 पर समाप्त होने वाला नंबर उनका है या नहीं।",
                    "WhatsApp ನಿಮ್ಮ ಸಂಪರ್ಕಗಳಲ್ಲಿನ ಫೋನ್ ಸಂಖ್ಯೆಗಳಿಂದ ಜನರನ್ನು ಹುಡುಕುತ್ತದೆ.\n\nಹಂತಗಳು:\n1. ವ್ಯಕ್ತಿಯ ಸಂಖ್ಯೆಯನ್ನು ದೇಶ ಕೋಡ್ ಸಹಿತ ಫೋನ್‌ನ Contacts ಆ್ಯಪ್‌ನಲ್ಲಿ ಉಳಿಸಿ.\n2. WhatsApp ತೆರೆಯಿರಿ ಮತ್ತು New chat ಆಯ್ಕೆಮಾಡಿ.\n3. ಉಳಿಸಿದ ಹೆಸರನ್ನು ಹುಡುಕಿ, ಸಂಭಾಷಣೆ ತೆರೆಯುವ ಮೊದಲು ಪರಿಶೀಲಿಸಿ.\n\nಉದಾಹರಣೆ: ಸಂದೇಶ ಕಳುಹಿಸುವ ಮೊದಲು 3210 ಎಂದು ಮುಗಿಯುವ ಸಂಖ್ಯೆ ಅವರದ್ದೇ ಎಂದು ಸಂಬಂಧಿಕರನ್ನು ಕೇಳಿ.",
                ),
                5,
            ),
            (
                "send-a-message",
                ("Send a message", "संदेश भेजें", "ಸಂದೇಶ ಕಳುಹಿಸಿ"),
                ("Choose the right conversation and read your message before sending.", "सही बातचीत चुनें और भेजने से पहले संदेश पढ़ें।", "ಸರಿಯಾದ ಸಂಭಾಷಣೆ ಆಯ್ಕೆಮಾಡಿ ಮತ್ತು ಕಳುಹಿಸುವ ಮೊದಲು ಸಂದೇಶ ಓದಿ."),
                (
                    "A message goes to the person or group shown at the top of the chat.\n\nSteps:\n1. Open the correct conversation and check the name at the top.\n2. Tap the message box and type a short message.\n3. Read it again, then tap Send when you are ready.\n\nExample: Type “I will call at 5” and check the name before sending. A sent message may be seen by everyone in a group.",
                    "संदेश चैट के ऊपर दिखाए व्यक्ति या समूह को जाता है।\n\nकदम:\n1. सही बातचीत खोलें और ऊपर नाम जाँचें।\n2. संदेश लिखने के लिए बॉक्स दबाएँ।\n3. संदेश फिर पढ़ें और तैयार होने पर Send दबाएँ।\n\nउदाहरण: “मैं 5 बजे फ़ोन करूँगा” लिखकर भेजने से पहले नाम जाँचें। समूह में भेजा संदेश सभी सदस्य देख सकते हैं।",
                    "ಸಂದೇಶವು ಚಾಟ್‌ನ ಮೇಲ್ಭಾಗದಲ್ಲಿ ಕಾಣುವ ವ್ಯಕ್ತಿ ಅಥವಾ ಗುಂಪಿಗೆ ಹೋಗುತ್ತದೆ.\n\nಹಂತಗಳು:\n1. ಸರಿಯಾದ ಸಂಭಾಷಣೆ ತೆರೆಯಿರಿ ಮತ್ತು ಮೇಲಿನ ಹೆಸರನ್ನು ಪರಿಶೀಲಿಸಿ.\n2. ಸಂದೇಶ ಪೆಟ್ಟಿಗೆಯನ್ನು ಒತ್ತಿ ಚಿಕ್ಕ ಸಂದೇಶ ಬರೆಯಿರಿ.\n3. ಮತ್ತೆ ಓದಿ, ಸಿದ್ಧವಾದಾಗ Send ಒತ್ತಿ.\n\nಉದಾಹರಣೆ: “ನಾನು 5 ಗಂಟೆಗೆ ಕರೆ ಮಾಡುತ್ತೇನೆ” ಎಂದು ಬರೆದು ಕಳುಹಿಸುವ ಮೊದಲು ಹೆಸರನ್ನು ನೋಡಿ. ಗುಂಪಿನಲ್ಲಿನ ಸಂದೇಶವನ್ನು ಎಲ್ಲರೂ ನೋಡಬಹುದು.",
                ),
                5,
            ),
            (
                "send-photos-and-documents",
                ("Send a photo or document", "फ़ोटो या दस्तावेज़ भेजें", "ಫೋಟೋ ಅಥವಾ ದಾಖಲೆಯನ್ನು ಕಳುಹಿಸಿ"),
                ("Review the recipient and file before sharing anything private.", "निजी चीज़ साझा करने से पहले व्यक्ति और फ़ाइल जाँचें।", "ಖಾಸಗಿ ವಿಷಯ ಹಂಚುವ ಮೊದಲು ಸ್ವೀಕರಿಸುವವರು ಮತ್ತು ಫೈಲ್ ಪರಿಶೀಲಿಸಿ."),
                (
                    "A photo or document can contain private information. Share it only when needed.\n\nSteps:\n1. Open the correct chat and check the person's name.\n2. Tap the attachment button and choose the photo or document.\n3. Review the preview and recipient, then tap Send only if both are correct.\n\nExample: Before sending a document, check that it is the intended file. Never send an OTP, UPI PIN or banking password.",
                    "फ़ोटो या दस्तावेज़ में निजी जानकारी हो सकती है। ज़रूरत होने पर ही साझा करें।\n\nकदम:\n1. सही चैट खोलें और व्यक्ति का नाम जाँचें।\n2. अटैचमेंट बटन दबाकर फ़ोटो या दस्तावेज़ चुनें।\n3. पूर्वावलोकन और प्राप्तकर्ता जाँचें; दोनों सही हों तभी Send दबाएँ।\n\nउदाहरण: दस्तावेज़ भेजने से पहले सही फ़ाइल जाँचें। OTP, UPI PIN या बैंक पासवर्ड कभी न भेजें।",
                    "ಫೋಟೋ ಅಥವಾ ದಾಖಲೆಯಲ್ಲಿ ಖಾಸಗಿ ಮಾಹಿತಿ ಇರಬಹುದು. ಅಗತ್ಯವಿದ್ದಾಗ ಮಾತ್ರ ಹಂಚಿಕೊಳ್ಳಿ.\n\nಹಂತಗಳು:\n1. ಸರಿಯಾದ ಚಾಟ್ ತೆರೆಯಿರಿ ಮತ್ತು ವ್ಯಕ್ತಿಯ ಹೆಸರನ್ನು ಪರಿಶೀಲಿಸಿ.\n2. ಅಟ್ಯಾಚ್‌ಮೆಂಟ್ ಬಟನ್ ಒತ್ತಿ ಫೋಟೋ ಅಥವಾ ದಾಖಲೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.\n3. ಪೂರ್ವವೀಕ್ಷಣೆ ಮತ್ತು ಸ್ವೀಕರಿಸುವವರನ್ನು ನೋಡಿ; ಎರಡೂ ಸರಿಯಾಗಿದ್ದರೆ ಮಾತ್ರ Send ಒತ್ತಿ.\n\nಉದಾಹರಣೆ: ದಾಖಲೆ ಕಳುಹಿಸುವ ಮೊದಲು ಸರಿಯಾದ ಫೈಲ್ ಆಯ್ಕೆಮಾಡಿದಿರಾ ನೋಡಿ. OTP, UPI PIN ಅಥವಾ ಬ್ಯಾಂಕ್ ಪಾಸ್‌ವರ್ಡ್ ಕಳುಹಿಸಬೇಡಿ.",
                ),
                6,
            ),
            (
                "send-a-voice-message",
                ("Send a voice message", "वॉइस संदेश भेजें", "ಧ್ವನಿ ಸಂದೇಶ ಕಳುಹಿಸಿ"),
                ("Record only what you mean to share and check the chat first.", "वही रिकॉर्ड करें जो साझा करना चाहते हैं और पहले चैट जाँचें।", "ಹಂಚಲು ಉದ್ದೇಶಿಸಿದುದನ್ನೇ ದಾಖಲಿಸಿ ಮತ್ತು ಮೊದಲು ಚಾಟ್ ಪರಿಶೀಲಿಸಿ."),
                (
                    "A voice message records your speech and sends it to the open chat.\n\nSteps:\n1. Check the person's name at the top of the chat.\n2. Press and hold the microphone button while speaking clearly.\n3. Release to send, or slide to cancel if you change your mind.\n\nExample: Record a short greeting. Do not speak private account details into a message.",
                    "वॉइस संदेश आपकी बात रिकॉर्ड करके खुली चैट में भेजता है।\n\nकदम:\n1. चैट के ऊपर व्यक्ति का नाम जाँचें।\n2. साफ़ बोलते हुए माइक्रोफ़ोन बटन दबाकर रखें।\n3. भेजने के लिए छोड़ें; मन बदलने पर रद्द करने का विकल्प चुनें।\n\nउदाहरण: छोटा अभिवादन रिकॉर्ड करें। खाते की निजी जानकारी संदेश में न बोलें।",
                    "ಧ್ವನಿ ಸಂದೇಶವು ನಿಮ್ಮ ಮಾತನ್ನು ದಾಖಲಿಸಿ ತೆರೆದಿರುವ ಚಾಟ್‌ಗೆ ಕಳುಹಿಸುತ್ತದೆ.\n\nಹಂತಗಳು:\n1. ಚಾಟ್‌ನ ಮೇಲಿನ ವ್ಯಕ್ತಿಯ ಹೆಸರನ್ನು ಪರಿಶೀಲಿಸಿ.\n2. ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡುತ್ತಾ ಮೈಕ್ರೊಫೋನ್ ಬಟನ್ ಒತ್ತಿಹಿಡಿಯಿರಿ.\n3. ಕಳುಹಿಸಲು ಬಿಡಿ; ಮನಸ್ಸು ಬದಲಾದರೆ ರದ್ದು ಮಾಡುವ ಆಯ್ಕೆ ಬಳಸಿ.\n\nಉದಾಹರಣೆ: ಚಿಕ್ಕ ಶುಭಾಶಯ ದಾಖಲಿಸಿ. ಖಾತೆಯ ಖಾಸಗಿ ವಿವರಗಳನ್ನು ಸಂದೇಶದಲ್ಲಿ ಹೇಳಬೇಡಿ.",
                ),
                5,
            ),
            (
                "audio-and-video-calls",
                ("Make an audio or video call", "ऑडियो या वीडियो कॉल करें", "ಆಡಿಯೋ ಅಥವಾ ವೀಡಿಯೊ ಕರೆ ಮಾಡಿ"),
                ("Check the person and choose the call button you want.", "व्यक्ति जाँचें और अपनी पसंद का कॉल बटन चुनें।", "ವ್ಯಕ್ತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ ನಿಮಗೆ ಬೇಕಾದ ಕರೆ ಬಟನ್ ಆಯ್ಕೆಮಾಡಿ."),
                (
                    "WhatsApp calls use the internet. Check your connection and who you are calling.\n\nSteps:\n1. Open the conversation and check the name at the top.\n2. Tap the phone icon for audio or the camera icon for video.\n3. Wait for the person to answer. Use the red button to end the call.\n\nExample: Ask your family member when they are free before starting a video call.",
                    "WhatsApp कॉल इंटरनेट से चलते हैं। इंटरनेट और जिस व्यक्ति को कॉल कर रहे हैं, उसे जाँचें।\n\nकदम:\n1. बातचीत खोलें और ऊपर नाम जाँचें।\n2. आवाज़ के लिए फ़ोन का और वीडियो के लिए कैमरे का निशान दबाएँ।\n3. व्यक्ति के जवाब का इंतज़ार करें। कॉल खत्म करने के लिए लाल बटन दबाएँ।\n\nउदाहरण: वीडियो कॉल से पहले परिवार सदस्य से पूछें कि वे कब खाली हैं।",
                    "WhatsApp ಕರೆಗಳು ಇಂಟರ್ನೆಟ್ ಬಳಸುತ್ತವೆ. ಸಂಪರ್ಕ ಮತ್ತು ಯಾರಿಗೆ ಕರೆ ಮಾಡುತ್ತಿದ್ದೀರಿ ಎಂದು ಪರಿಶೀಲಿಸಿ.\n\nಹಂತಗಳು:\n1. ಸಂಭಾಷಣೆ ತೆರೆಯಿರಿ ಮತ್ತು ಮೇಲಿನ ಹೆಸರನ್ನು ಪರಿಶೀಲಿಸಿ.\n2. ಧ್ವನಿಗಾಗಿ ಫೋನ್ ಗುರುತು ಅಥವಾ ವೀಡಿಯೊಗಾಗಿ ಕ್ಯಾಮೆರಾ ಗುರುತು ಒತ್ತಿ.\n3. ವ್ಯಕ್ತಿ ಉತ್ತರಿಸುವವರೆಗೆ ಕಾಯಿರಿ. ಮುಗಿಸಲು ಕೆಂಪು ಬಟನ್ ಒತ್ತಿ.\n\nಉದಾಹರಣೆ: ವೀಡಿಯೊ ಕರೆಗೂ ಮೊದಲು ಕುಟುಂಬದವರ ಬಿಡುವಿನ ಸಮಯ ಕೇಳಿ.",
                ),
                5,
            ),
            (
                "whatsapp-privacy-settings",
                ("Review WhatsApp privacy settings", "WhatsApp की गोपनीयता सेटिंग देखें", "WhatsApp ಗೌಪ್ಯತೆ ಸೆಟ್ಟಿಂಗ್ ಪರಿಶೀಲಿಸಿ"),
                ("Choose who can see your information and add you to groups.", "चुनें कि आपकी जानकारी और समूहों को कौन देख सकता है।", "ನಿಮ್ಮ ಮಾಹಿತಿ ಮತ್ತು ಗುಂಪುಗಳನ್ನು ಯಾರು ನೋಡಬಹುದು ಎಂದು ಆಯ್ಕೆಮಾಡಿ."),
                (
                    "Privacy settings help control who sees some profile details. Options may change with app updates.\n\nSteps:\n1. Open WhatsApp Settings and choose Privacy.\n2. Review options such as profile photo, last seen and groups.\n3. Choose contacts or another option you understand; ask a trusted person if unsure.\n\nExample: Set group invitations to contacts so strangers cannot add you easily. Never share a verification code with anyone.",
                    "गोपनीयता सेटिंग से आप चुनते हैं कि आपकी कुछ प्रोफ़ाइल जानकारी कौन देख सकता है। ऐप अपडेट के साथ विकल्प बदल सकते हैं।\n\nकदम:\n1. WhatsApp Settings खोलें और Privacy चुनें।\n2. प्रोफ़ाइल फ़ोटो, last seen और समूह जैसे विकल्प देखें।\n3. समझ में आने वाला विकल्प चुनें; संदेह हो तो भरोसेमंद व्यक्ति से पूछें।\n\nउदाहरण: समूह आमंत्रण contacts तक रखें ताकि अनजान लोग आसानी से न जोड़ें। सत्यापन कोड किसी को न बताएँ।",
                    "ಗೌಪ್ಯತೆ ಸೆಟ್ಟಿಂಗ್‌ಗಳು ಕೆಲವು ಪ್ರೊಫೈಲ್ ವಿವರಗಳನ್ನು ಯಾರು ನೋಡಬಹುದು ಎಂದು ನಿಯಂತ್ರಿಸುತ್ತವೆ. ಅಪ್‌ಡೇಟ್‌ಗಳೊಂದಿಗೆ ಆಯ್ಕೆಗಳು ಬದಲಾಗಬಹುದು.\n\nಹಂತಗಳು:\n1. WhatsApp Settings ತೆರೆಯಿರಿ ಮತ್ತು Privacy ಆಯ್ಕೆಮಾಡಿ.\n2. ಪ್ರೊಫೈಲ್ ಫೋಟೋ, last seen ಮತ್ತು ಗುಂಪುಗಳ ಆಯ್ಕೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.\n3. ಅರ್ಥವಾಗುವ ಆಯ್ಕೆ ಆರಿಸಿ; ಅನುಮಾನವಿದ್ದರೆ ನಂಬಿಕೆಯ ವ್ಯಕ್ತಿಯನ್ನು ಕೇಳಿ.\n\nಉದಾಹರಣೆ: ಅಪರಿಚಿತರು ಸುಲಭವಾಗಿ ಸೇರಿಸದಂತೆ ಗುಂಪು ಆಹ್ವಾನಗಳನ್ನು contacts ಗೆ ಮಿತಿಗೊಳಿಸಿ. ಪರಿಶೀಲನಾ ಕೋಡ್ ಯಾರಿಗೂ ಹೇಳಬೇಡಿ.",
                ),
                6,
            ),
        ],
    },
    {
        "slug": "digital-payments-upi",
        "category": "digital-payments",
        "title": ("Digital Payments and UPI", "डिजिटल भुगतान और UPI", "ಡಿಜಿಟಲ್ ಪಾವತಿ ಮತ್ತು UPI"),
        "description": (
            "Understand UPI safety before using a payment app. No lesson sends money.",
            "भुगतान ऐप इस्तेमाल करने से पहले UPI सुरक्षा समझें। कोई पाठ पैसे नहीं भेजता।",
            "ಪಾವತಿ ಆ್ಯಪ್ ಬಳಸುವ ಮೊದಲು UPI ಸುರಕ್ಷತೆ ತಿಳಿಯಿರಿ. ಯಾವುದೇ ಪಾಠ ಹಣ ಕಳುಹಿಸುವುದಿಲ್ಲ.",
        ),
        "lessons": [
            (
                "understand-upi",
                ("Understand what UPI does", "समझें कि UPI क्या करता है", "UPI ಏನು ಮಾಡುತ್ತದೆ ತಿಳಿಯಿರಿ"),
                ("UPI moves money between bank accounts when you approve a payment.", "आप भुगतान मंज़ूर करें तभी UPI बैंक खातों के बीच पैसा भेजता है।", "ನೀವು ಪಾವತಿಯನ್ನು ಅನುಮೋದಿಸಿದಾಗ ಮಾತ್ರ UPI ಬ್ಯಾಂಕ್ ಖಾತೆಗಳ ನಡುವೆ ಹಣ ಕಳುಹಿಸುತ್ತದೆ."),
                (
                    "UPI is a way to send or receive money using a bank-linked app. A UPI PIN approves a payment; it is not needed to receive money.\n\nSteps:\n1. Use only a payment app you chose and obtained from its official store.\n2. Read the amount and recipient before approving any payment.\n3. Enter your PIN only inside the official app when you intend to pay. Never tell it to anyone.\n\nExample: If someone says “enter your PIN to receive a refund,” stop. A PIN entry can approve money leaving your account.",
                    "UPI बैंक से जुड़े ऐप के ज़रिए पैसे भेजने या पाने का तरीका है। UPI PIN भुगतान मंज़ूर करता है; पैसे पाने के लिए इसकी ज़रूरत नहीं होती।\n\nकदम:\n1. केवल वही भुगतान ऐप इस्तेमाल करें जिसे आपने आधिकारिक स्टोर से चुना हो।\n2. भुगतान मंज़ूर करने से पहले राशि और प्राप्तकर्ता पढ़ें।\n3. भुगतान करना हो तभी आधिकारिक ऐप में PIN डालें। इसे किसी को न बताएँ।\n\nउदाहरण: कोई “रिफ़ंड पाने के लिए PIN डालें” कहे तो रुकें। PIN डालने से खाते से पैसा जा सकता है।",
                    "UPI ಎನ್ನುವುದು ಬ್ಯಾಂಕ್‌ಗೆ ಸಂಪರ್ಕಿತ ಆ್ಯಪ್ ಮೂಲಕ ಹಣ ಕಳುಹಿಸುವ ಅಥವಾ ಪಡೆಯುವ ವಿಧಾನ. UPI PIN ಪಾವತಿಯನ್ನು ಅನುಮೋದಿಸುತ್ತದೆ; ಹಣ ಪಡೆಯಲು ಅದು ಬೇಕಾಗುವುದಿಲ್ಲ.\n\nಹಂತಗಳು:\n1. ಅಧಿಕೃತ ಸ್ಟೋರ್‌ನಿಂದ ನೀವು ಆಯ್ಕೆಮಾಡಿದ ಪಾವತಿ ಆ್ಯಪ್ ಮಾತ್ರ ಬಳಸಿ.\n2. ಪಾವತಿ ಅನುಮೋದಿಸುವ ಮೊದಲು ಮೊತ್ತ ಮತ್ತು ಸ್ವೀಕರಿಸುವವರನ್ನು ಓದಿ.\n3. ಪಾವತಿಸಲು ಉದ್ದೇಶಿಸಿದಾಗ ಮಾತ್ರ ಅಧಿಕೃತ ಆ್ಯಪ್‌ನಲ್ಲಿ PIN ನಮೂದಿಸಿ. ಅದನ್ನು ಯಾರಿಗೂ ಹೇಳಬೇಡಿ.\n\nಉದಾಹರಣೆ: “ಮರುಪಾವತಿ ಪಡೆಯಲು PIN ನಮೂದಿಸಿ” ಎಂದರೆ ನಿಲ್ಲಿ. PIN ನಮೂದಿಸಿದರೆ ನಿಮ್ಮ ಖಾತೆಯಿಂದ ಹಣ ಹೋಗಬಹುದು.",
                ),
                6,
            ),
            (
                "choose-a-upi-app",
                ("Choose a UPI app carefully", "UPI ऐप सावधानी से चुनें", "UPI ಆ್ಯಪ್ ಅನ್ನು ಎಚ್ಚರಿಕೆಯಿಂದ ಆಯ್ಕೆಮಾಡಿ"),
                ("Get the app from an official store and check its publisher.", "ऐप आधिकारिक स्टोर से लें और प्रकाशक जाँचें।", "ಅಧಿಕೃತ ಸ್ಟೋರ್‌ನಿಂದ ಆ್ಯಪ್ ಪಡೆದು ಪ್ರಕಾಶಕರನ್ನು ಪರಿಶೀಲಿಸಿ."),
                (
                    "A payment app connects to sensitive financial services, so take time to check it.\n\nSteps:\n1. Open the official app store yourself; do not use a message link.\n2. Check the exact app name and publisher, and read the permissions it requests.\n3. Ask your bank or a trusted helper if you are unsure. Never share your PIN during setup.\n\nExample: A message offering a “new faster UPI app” is not proof that the app is genuine.",
                    "भुगतान ऐप संवेदनशील वित्तीय सेवाओं से जुड़ता है, इसलिए जाँचने का समय लें।\n\nकदम:\n1. ऐप स्टोर खुद खोलें; संदेश में दिया लिंक न इस्तेमाल करें।\n2. सही ऐप नाम, प्रकाशक और माँगी गई अनुमतियाँ जाँचें।\n3. संदेह हो तो बैंक या भरोसेमंद सहायक से पूछें। सेटअप में PIN न बताएँ।\n\nउदाहरण: “नया तेज़ UPI ऐप” वाला संदेश ऐप के असली होने का प्रमाण नहीं है।",
                    "ಪಾವತಿ ಆ್ಯಪ್ ಸೂಕ್ಷ್ಮ ಹಣಕಾಸು ಸೇವೆಗಳಿಗೆ ಸಂಪರ್ಕಿಸುತ್ತದೆ; ಆದ್ದರಿಂದ ಪರಿಶೀಲಿಸಲು ಸಮಯ ತೆಗೆದುಕೊಳ್ಳಿ.\n\nಹಂತಗಳು:\n1. ಆ್ಯಪ್ ಸ್ಟೋರ್ ಅನ್ನು ನೀವೇ ತೆರೆಯಿರಿ; ಸಂದೇಶದ ಲಿಂಕ್ ಬಳಸಬೇಡಿ.\n2. ಸರಿಯಾದ ಆ್ಯಪ್ ಹೆಸರು, ಪ್ರಕಾಶಕರು ಮತ್ತು ಅದು ಕೇಳುವ ಅನುಮತಿಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.\n3. ಅನುಮಾನವಿದ್ದರೆ ಬ್ಯಾಂಕ್ ಅಥವಾ ನಂಬಿಕೆಯ ಸಹಾಯಕರನ್ನು ಕೇಳಿ. ಸೆಟಪ್ ವೇಳೆ PIN ಹೇಳಬೇಡಿ.\n\nಉದಾಹರಣೆ: “ಹೊಸ ವೇಗದ UPI ಆ್ಯಪ್” ಎಂಬ ಸಂದೇಶವು ಆ್ಯಪ್ ನಿಜವಾದದ್ದು ಎಂಬ ಸಾಕ್ಷಿಯಲ್ಲ.",
                ),
                5,
            ),
            (
                "understand-qr-codes",
                ("Understand payment QR codes", "भुगतान QR कोड समझें", "ಪಾವತಿ QR ಕೋಡ್ ತಿಳಿಯಿರಿ"),
                ("Scanning a QR code can prepare a payment; verify who receives it.", "QR कोड स्कैन करने से भुगतान तैयार हो सकता है; प्राप्तकर्ता जाँचें।", "QR ಕೋಡ್ ಸ್ಕ್ಯಾನ್ ಮಾಡಿದರೆ ಪಾವತಿ ಸಿದ್ಧವಾಗಬಹುದು; ಸ್ವೀಕರಿಸುವವರನ್ನು ಪರಿಶೀಲಿಸಿ."),
                (
                    "A payment QR code contains payment details. Scanning it does not prove who sent it.\n\nSteps:\n1. Scan only when you intended to pay the person or shop in front of you.\n2. Check the recipient name and amount shown in your payment app.\n3. Cancel if the name or amount is unexpected. Never enter a PIN just to receive money.\n\nExample: A stranger sends a QR image and says it will credit a prize. Do not scan or approve it.",
                    "भुगतान QR कोड में भुगतान की जानकारी होती है। स्कैन करने से भेजने वाले की पहचान साबित नहीं होती।\n\nकदम:\n1. तभी स्कैन करें जब आप सामने मौजूद व्यक्ति या दुकान को भुगतान करना चाहते हों।\n2. भुगतान ऐप में दिखा प्राप्तकर्ता नाम और राशि जाँचें।\n3. नाम या राशि अलग हो तो रद्द करें। पैसे पाने के लिए PIN न डालें।\n\nउदाहरण: कोई अनजान व्यक्ति इनाम पाने के लिए QR तस्वीर भेजे तो स्कैन या मंज़ूर न करें।",
                    "ಪಾವತಿ QR ಕೋಡ್‌ನಲ್ಲಿ ಪಾವತಿ ವಿವರಗಳಿರುತ್ತವೆ. ಸ್ಕ್ಯಾನ್ ಮಾಡಿದರೆ ಕಳುಹಿಸಿದವರ ಗುರುತು ಖಚಿತವಾಗುವುದಿಲ್ಲ.\n\nಹಂತಗಳು:\n1. ಎದುರಿರುವ ವ್ಯಕ್ತಿ ಅಥವಾ ಅಂಗಡಿಗೆ ಪಾವತಿಸಲು ಉದ್ದೇಶಿಸಿದಾಗ ಮಾತ್ರ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ.\n2. ಪಾವತಿ ಆ್ಯಪ್‌ನಲ್ಲಿ ಕಾಣುವ ಸ್ವೀಕರಿಸುವವರ ಹೆಸರು ಮತ್ತು ಮೊತ್ತ ಪರಿಶೀಲಿಸಿ.\n3. ಹೆಸರು ಅಥವಾ ಮೊತ್ತ ನಿರೀಕ್ಷಿತವಲ್ಲದಿದ್ದರೆ ರದ್ದುಮಾಡಿ. ಹಣ ಪಡೆಯಲು PIN ನಮೂದಿಸಬೇಡಿ.\n\nಉದಾಹರಣೆ: ಬಹುಮಾನ ಜಮೆಯಾಗಲು ಅಪರಿಚಿತರು QR ಚಿತ್ರ ಕಳುಹಿಸಿದರೆ ಸ್ಕ್ಯಾನ್ ಅಥವಾ ಅನುಮೋದನೆ ಮಾಡಬೇಡಿ.",
                ),
                5,
            ),
            (
                "send-and-receive-payments",
                ("Send and receive payments safely", "सुरक्षित रूप से पैसे भेजें और पाएँ", "ಸುರಕ್ಷಿತವಾಗಿ ಹಣ ಕಳುಹಿಸಿ ಮತ್ತು ಪಡೆಯಿರಿ"),
                ("Check the recipient and amount; never reveal your PIN.", "प्राप्तकर्ता और राशि जाँचें; PIN कभी न बताएँ।", "ಸ್ವೀಕರಿಸುವವರು ಮತ್ತು ಮೊತ್ತ ಪರಿಶೀಲಿಸಿ; PIN ಅನ್ನು ಎಂದಿಗೂ ಹೇಳಬೇಡಿ."),
                (
                    "A payment is real money, not a practice step. Take your time and stop if anything is unclear.\n\nSteps:\n1. Confirm the recipient with them directly, especially for a new payment.\n2. Check the amount and name shown by the official payment app.\n3. Approve only if both are right. To receive money, you do not need to enter your PIN or scan a sender's QR code.\n\nExample: A family member says they sent money. Check your own bank or payment app; do not trust a screenshot alone.",
                    "भुगतान असली पैसा है, अभ्यास नहीं। समय लें और कुछ समझ न आए तो रुकें।\n\nकदम:\n1. प्राप्तकर्ता से सीधे पुष्टि करें, खासकर पहली बार भुगतान करते समय।\n2. आधिकारिक भुगतान ऐप में दिखी राशि और नाम जाँचें।\n3. दोनों सही हों तभी मंज़ूर करें। पैसे पाने के लिए PIN डालने या भेजने वाले का QR स्कैन करने की ज़रूरत नहीं।\n\nउदाहरण: परिवार सदस्य कहे कि पैसा भेजा है। अपने बैंक या ऐप में देखें; केवल स्क्रीनशॉट पर भरोसा न करें।",
                    "ಪಾವತಿ ನಿಜವಾದ ಹಣ; ಇದು ಅಭ್ಯಾಸ ಹಂತವಲ್ಲ. ಸಮಯ ತೆಗೆದುಕೊಳ್ಳಿ; ಏನಾದರೂ ಅರ್ಥವಾಗದಿದ್ದರೆ ನಿಲ್ಲಿ.\n\nಹಂತಗಳು:\n1. ವಿಶೇಷವಾಗಿ ಹೊಸ ಪಾವತಿಗೆ, ಸ್ವೀಕರಿಸುವವರನ್ನು ನೇರವಾಗಿ ದೃಢೀಕರಿಸಿ.\n2. ಅಧಿಕೃತ ಪಾವತಿ ಆ್ಯಪ್‌ನಲ್ಲಿ ತೋರಿದ ಮೊತ್ತ ಮತ್ತು ಹೆಸರನ್ನು ಪರಿಶೀಲಿಸಿ.\n3. ಎರಡೂ ಸರಿಯಾಗಿದ್ದರೆ ಮಾತ್ರ ಅನುಮೋದಿಸಿ. ಹಣ ಪಡೆಯಲು PIN ನಮೂದಿಸುವ ಅಥವಾ ಕಳುಹಿಸಿದವರ QR ಸ್ಕ್ಯಾನ್ ಮಾಡುವ ಅಗತ್ಯವಿಲ್ಲ.\n\nಉದಾಹರಣೆ: ಕುಟುಂಬದವರು ಹಣ ಕಳುಹಿಸಿದ್ದೇವೆ ಎಂದರೆ ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ಅಥವಾ ಆ್ಯಪ್ ಪರಿಶೀಲಿಸಿ; ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ಮಾತ್ರ ನಂಬಬೇಡಿ.",
                ),
                6,
            ),
            (
                "check-transaction-status",
                ("Check a transaction status", "लेन-देन की स्थिति जाँचें", "ವಹಿವಾಟಿನ ಸ್ಥಿತಿ ಪರಿಶೀಲಿಸಿ"),
                ("Read the status in your own app before trying again.", "फिर से करने से पहले अपने ऐप में स्थिति पढ़ें।", "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸುವ ಮೊದಲು ನಿಮ್ಮ ಆ್ಯಪ್‌ನಲ್ಲಿನ ಸ್ಥಿತಿ ಓದಿ."),
                (
                    "A payment may show pending, successful or failed. A message from another person is not your bank record.\n\nSteps:\n1. Open your own official payment app or bank app.\n2. Find transaction history and check the date, amount and status.\n3. If pending or unclear, wait and contact your bank through its official channel before trying again.\n\nExample: Do not pay a second time just because a screen is slow. First check whether the first payment went through.",
                    "भुगतान की स्थिति pending, successful या failed दिख सकती है। किसी दूसरे का संदेश आपका बैंक रिकॉर्ड नहीं है।\n\nकदम:\n1. अपना आधिकारिक भुगतान या बैंक ऐप खोलें।\n2. लेन-देन इतिहास में तारीख, राशि और स्थिति देखें।\n3. pending या अस्पष्ट हो तो इंतज़ार करें और दोबारा करने से पहले बैंक के आधिकारिक माध्यम से पूछें।\n\nउदाहरण: स्क्रीन धीमी हो तो तुरंत दूसरी बार भुगतान न करें। पहले देखें कि पहला भुगतान हुआ या नहीं।",
                    "ಪಾವತಿ pending, successful ಅಥವಾ failed ಎಂದು ಕಾಣಬಹುದು. ಇನ್ನೊಬ್ಬರ ಸಂದೇಶ ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ದಾಖಲೆ ಅಲ್ಲ.\n\nಹಂತಗಳು:\n1. ನಿಮ್ಮದೇ ಅಧಿಕೃತ ಪಾವತಿ ಅಥವಾ ಬ್ಯಾಂಕ್ ಆ್ಯಪ್ ತೆರೆಯಿರಿ.\n2. ವಹಿವಾಟಿನ ಇತಿಹಾಸದಲ್ಲಿ ದಿನಾಂಕ, ಮೊತ್ತ ಮತ್ತು ಸ್ಥಿತಿ ಪರಿಶೀಲಿಸಿ.\n3. pending ಅಥವಾ ಸ್ಪಷ್ಟವಿಲ್ಲದಿದ್ದರೆ ಕಾಯಿರಿ; ಮತ್ತೆ ಪ್ರಯತ್ನಿಸುವ ಮೊದಲು ಅಧಿಕೃತ ಬ್ಯಾಂಕ್ ಮಾರ್ಗದಲ್ಲಿ ಸಂಪರ್ಕಿಸಿ.\n\nಉದಾಹರಣೆ: ಪರದೆ ನಿಧಾನವಾದರೆ ತಕ್ಷಣ ಎರಡನೇ ಬಾರಿ ಪಾವತಿಸಬೇಡಿ. ಮೊದಲ ಪಾವತಿ ನಡೆದಿದೆಯೇ ಎಂದು ಮೊದಲು ನೋಡಿ.",
                ),
                5,
            ),
            (
                "recognize-payment-fraud",
                ("Recognize payment fraud", "भुगतान धोखाधड़ी पहचानें", "ಪಾವತಿ ವಂಚನೆಯನ್ನು ಗುರುತಿಸಿ"),
                ("Urgency, secrecy and PIN requests are warning signs.", "जल्दबाज़ी, गोपनीयता और PIN माँगना खतरे के संकेत हैं।", "ಆತುರ, ರಹಸ್ಯವಾಗಿಡಲು ಹೇಳುವುದು ಮತ್ತು PIN ಕೇಳುವುದು ಎಚ್ಚರಿಕೆಯ ಸೂಚನೆಗಳು."),
                (
                    "Fraudsters may pretend to be a bank, shop, family member or helper.\n\nSteps:\n1. Pause if someone pressures you to act immediately or keep a payment secret.\n2. Never share a UPI PIN, OTP, password or screen-sharing access.\n3. Call the bank using the number on your card or official bank website if a payment seems wrong.\n\nExample: A caller promising a refund asks you to approve a collect request. Do not approve it unless you truly intend to pay that person.",
                    "धोखेबाज़ बैंक, दुकान, परिवार सदस्य या सहायक बन सकते हैं।\n\nकदम:\n1. कोई तुरंत काम करने या भुगतान छिपाने का दबाव डाले तो रुकें।\n2. UPI PIN, OTP, पासवर्ड या स्क्रीन साझा करने की अनुमति न दें।\n3. भुगतान गलत लगे तो कार्ड या आधिकारिक बैंक वेबसाइट पर दिए नंबर से बैंक को कॉल करें।\n\nउदाहरण: रिफ़ंड का वादा करके कोई collect request मंज़ूर करने को कहे तो न करें, जब तक आप सच में उसे भुगतान नहीं करना चाहते।",
                    "ವಂಚಕರು ಬ್ಯಾಂಕ್, ಅಂಗಡಿ, ಕುಟುಂಬದವರು ಅಥವಾ ಸಹಾಯಕರಂತೆ ನಟಿಸಬಹುದು.\n\nಹಂತಗಳು:\n1. ತಕ್ಷಣ ಕ್ರಮ ಕೈಗೊಳ್ಳಲು ಅಥವಾ ಪಾವತಿಯನ್ನು ರಹಸ್ಯವಾಗಿಡಲು ಒತ್ತಡ ಬಂದರೆ ನಿಲ್ಲಿ.\n2. UPI PIN, OTP, ಪಾಸ್‌ವರ್ಡ್ ಅಥವಾ ಪರದೆ ಹಂಚುವ ಅನುಮತಿ ನೀಡಬೇಡಿ.\n3. ಪಾವತಿ ತಪ್ಪಾಗಿದೆ ಎಂದು ಕಂಡರೆ ಕಾರ್ಡ್ ಅಥವಾ ಅಧಿಕೃತ ಬ್ಯಾಂಕ್ ತಾಣದಲ್ಲಿರುವ ಸಂಖ್ಯೆಗೆ ಕರೆ ಮಾಡಿ.\n\nಉದಾಹರಣೆ: ಮರುಪಾವತಿ ಕೊಡುತ್ತೇವೆಂದು ಕರೆ ಮಾಡಿ collect ವಿನಂತಿ ಅನುಮೋದಿಸಲು ಹೇಳಿದರೆ, ನೀವು ಆ ವ್ಯಕ್ತಿಗೆ ಪಾವತಿಸಲು ಉದ್ದೇಶಿಸದಿದ್ದರೆ ಒಪ್ಪಬೇಡಿ.",
                ),
                6,
            ),
        ],
    },
    {
        "slug": "internet-safety-cybersecurity",
        "category": "online-safety",
        "title": ("Internet Safety and Cybersecurity", "इंटरनेट सुरक्षा और साइबर बचाव", "ಇಂಟರ್ನೆಟ್ ಸುರಕ್ಷತೆ ಮತ್ತು ಸೈಬರ್ ಭದ್ರತೆ"),
        "description": (
            "Learn how to pause, check and get help when something online feels wrong.",
            "ऑनलाइन कुछ गलत लगे तो रुकना, जाँचना और मदद लेना सीखें।",
            "ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಏನಾದರೂ ತಪ್ಪೆನಿಸಿದರೆ ನಿಲ್ಲುವುದು, ಪರಿಶೀಲಿಸುವುದು ಮತ್ತು ನೆರವು ಪಡೆಯುವುದು ಕಲಿಯಿರಿ.",
        ),
        "lessons": [
            (
                "identify-fraudulent-calls",
                ("Identify fraudulent calls", "धोखाधड़ी वाली कॉल पहचानें", "ವಂಚನೆಯ ಕರೆಗಳನ್ನು ಗುರುತಿಸಿ"),
                ("A caller's story is not proof of who they are.", "कॉल करने वाले की बात उनकी पहचान का प्रमाण नहीं है।", "ಕರೆ ಮಾಡಿದವರ ಮಾತು ಅವರ ಗುರುತಿನ ಸಾಕ್ಷಿಯಲ್ಲ."),
                (
                    "A caller may pretend to be from a bank, police office or delivery company and create fear.\n\nSteps:\n1. Pause when a caller threatens arrest, account closure or immediate loss.\n2. Do not share OTPs, PINs, passwords or remote-access codes.\n3. End the call and contact the organization using a number you find independently.\n\nExample: If a caller says your account will close today, hang up and call the bank using the number printed on your card.",
                    "कॉल करने वाला बैंक, पुलिस या डिलीवरी कंपनी बनकर डर पैदा कर सकता है।\n\nकदम:\n1. गिरफ़्तारी, खाता बंद होने या तुरंत नुकसान की धमकी मिले तो रुकें।\n2. OTP, PIN, पासवर्ड या दूर से फ़ोन चलाने का कोड न दें।\n3. कॉल काटें और संस्था का नंबर खुद खोजकर संपर्क करें।\n\nउदाहरण: खाता आज बंद होने की बात कहे तो कॉल काटें और कार्ड पर छपे नंबर से बैंक को कॉल करें।",
                    "ಕರೆ ಮಾಡಿದವರು ಬ್ಯಾಂಕ್, ಪೊಲೀಸ್ ಕಚೇರಿ ಅಥವಾ ವಿತರಣಾ ಸಂಸ್ಥೆಯಂತೆ ನಟಿಸಿ ಭಯ ಹುಟ್ಟಿಸಬಹುದು.\n\nಹಂತಗಳು:\n1. ಬಂಧನ, ಖಾತೆ ಮುಚ್ಚುವಿಕೆ ಅಥವಾ ತಕ್ಷಣದ ನಷ್ಟದ ಬೆದರಿಕೆ ಬಂದರೆ ನಿಲ್ಲಿ.\n2. OTP, PIN, ಪಾಸ್‌ವರ್ಡ್ ಅಥವಾ ದೂರದಿಂದ ನಿಯಂತ್ರಿಸುವ ಕೋಡ್ ಹಂಚಿಕೊಳ್ಳಬೇಡಿ.\n3. ಕರೆ ಮುಗಿಸಿ, ಸಂಸ್ಥೆಯ ಸಂಖ್ಯೆಯನ್ನು ನೀವೇ ಹುಡುಕಿ ಸಂಪರ್ಕಿಸಿ.\n\nಉದಾಹರಣೆ: ಇಂದು ಖಾತೆ ಮುಚ್ಚುತ್ತದೆ ಎಂದರೆ ಕರೆ ಮುಗಿಸಿ ಕಾರ್ಡ್‌ನಲ್ಲಿರುವ ಸಂಖ್ಯೆಗೆ ಬ್ಯಾಂಕ್ ಕರೆ ಮಾಡಿ.",
                ),
                5,
            ),
            (
                "protect-otp",
                ("Keep OTPs private", "OTP निजी रखें", "OTP ಅನ್ನು ಖಾಸಗಿಯಾಗಿ ಇಡಿ"),
                ("An OTP is a temporary code for you; never read it to a caller.", "OTP आपके लिए अस्थायी कोड है; कॉल करने वाले को न बताएँ।", "OTP ನಿಮಗಾಗಿ ತಾತ್ಕಾಲಿಕ ಕೋಡ್; ಕರೆ ಮಾಡಿದವರಿಗೆ ಹೇಳಬೇಡಿ."),
                (
                    "A one-time password can help approve sign-in or a transaction. Scammers try to get it from you.\n\nSteps:\n1. Read the message yourself and check what action the code is for.\n2. Enter it only in the official app or website you opened yourself.\n3. Never tell or forward the code, even if a caller says they are helping.\n\nExample: If you did not ask for a sign-in code, do not use it. Contact the service through its official channel.",
                    "OTP से साइन-इन या लेन-देन की पुष्टि हो सकती है। धोखेबाज़ आपसे यह कोड माँगते हैं।\n\nकदम:\n1. संदेश खुद पढ़ें और देखें कि कोड किस काम के लिए है।\n2. कोड केवल उस आधिकारिक ऐप या वेबसाइट में डालें जिसे आपने खुद खोला है।\n3. मदद करने का दावा करने वाले को भी कोड न बताएँ या भेजें।\n\nउदाहरण: आपने साइन-इन कोड नहीं माँगा तो उसका उपयोग न करें। आधिकारिक माध्यम से सेवा से संपर्क करें।",
                    "ಒನ್-ಟೈಮ್ ಪಾಸ್‌ವರ್ಡ್ ಸೈನ್-ಇನ್ ಅಥವಾ ವಹಿವಾಟನ್ನು ಅನುಮೋದಿಸಬಹುದು. ವಂಚಕರು ಈ ಕೋಡ್ ಪಡೆಯಲು ಪ್ರಯತ್ನಿಸುತ್ತಾರೆ.\n\nಹಂತಗಳು:\n1. ಸಂದೇಶವನ್ನು ನೀವೇ ಓದಿ, ಕೋಡ್ ಯಾವ ಕೆಲಸಕ್ಕೆ ಎಂದು ಪರಿಶೀಲಿಸಿ.\n2. ನೀವೇ ತೆರೆದ ಅಧಿಕೃತ ಆ್ಯಪ್ ಅಥವಾ ವೆಬ್‌ಸೈಟ್‌ನಲ್ಲಿ ಮಾತ್ರ ನಮೂದಿಸಿ.\n3. ಸಹಾಯ ಮಾಡುತ್ತೇನೆ ಎಂದರೂ ಕರೆ ಮಾಡಿದವರಿಗೆ ಕೋಡ್ ಹೇಳಬೇಡಿ ಅಥವಾ ಕಳುಹಿಸಬೇಡಿ.\n\nಉದಾಹರಣೆ: ನೀವು ಸೈನ್-ಇನ್ ಕೋಡ್ ಕೇಳಿರದಿದ್ದರೆ ಬಳಸಬೇಡಿ. ಅಧಿಕೃತ ಮಾರ್ಗದಲ್ಲಿ ಸೇವೆಯನ್ನು ಸಂಪರ್ಕಿಸಿ.",
                ),
                5,
            ),
            (
                "recognize-fake-links",
                ("Recognize fake links", "नकली लिंक पहचानें", "ನಕಲಿ ಲಿಂಕ್‌ಗಳನ್ನು ಗುರುತಿಸಿ"),
                ("A familiar logo does not prove that a page is genuine.", "पहचाना लोगो होने से पेज असली साबित नहीं होता।", "ಪರಿಚಿತ ಲೋಗೋ ಇದ್ದರೆ ಮಾತ್ರ ಪುಟ ನಿಜವೆಂದು ಸಾಬೀತಾಗುವುದಿಲ್ಲ."),
                (
                    "A fake link may lead to a page that copies a real service and steals details.\n\nSteps:\n1. Do not open unexpected links about prizes, refunds, account blocks or urgent bills.\n2. Check the full website address carefully; small spelling changes can be important.\n3. Open the official app or type a known address yourself instead of following the message.\n\nExample: A link with extra letters in a bank name is suspicious even if the page shows the bank's logo.",
                    "नकली लिंक असली सेवा जैसी दिखने वाली वेबसाइट खोलकर जानकारी चुरा सकती है।\n\nकदम:\n1. इनाम, रिफ़ंड, खाता बंद होने या तुरंत बिल की अनपेक्षित लिंक न खोलें।\n2. पूरा वेबसाइट पता ध्यान से पढ़ें; छोटी वर्तनी का अंतर भी ज़रूरी है।\n3. संदेश की लिंक के बजाय आधिकारिक ऐप खोलें या जाना-पहचाना पता खुद लिखें।\n\nउदाहरण: बैंक के नाम में अतिरिक्त अक्षर वाली लिंक संदिग्ध है, भले पेज पर बैंक का लोगो हो।",
                    "ನಕಲಿ ಲಿಂಕ್ ನಿಜವಾದ ಸೇವೆಯಂತೆ ಕಾಣುವ ಪುಟ ತೆರೆದು ವಿವರಗಳನ್ನು ಕದಿಯಬಹುದು.\n\nಹಂತಗಳು:\n1. ಬಹುಮಾನ, ಮರುಪಾವತಿ, ಖಾತೆ ನಿರ್ಬಂಧ ಅಥವಾ ತುರ್ತು ಬಿಲ್ ಬಗ್ಗೆ ಬಂದ ಅನಿರೀಕ್ಷಿತ ಲಿಂಕ್ ತೆರೆಯಬೇಡಿ.\n2. ಪೂರ್ಣ ವೆಬ್ ವಿಳಾಸವನ್ನು ಎಚ್ಚರಿಕೆಯಿಂದ ನೋಡಿ; ಸಣ್ಣ ಅಕ್ಷರದ ವ್ಯತ್ಯಾಸವೂ ಮುಖ್ಯ.\n3. ಸಂದೇಶದ ಲಿಂಕ್ ಬದಲು ಅಧಿಕೃತ ಆ್ಯಪ್ ತೆರೆಯಿರಿ ಅಥವಾ ಪರಿಚಿತ ವಿಳಾಸವನ್ನು ನೀವೇ ನಮೂದಿಸಿ.\n\nಉದಾಹರಣೆ: ಬ್ಯಾಂಕ್ ಹೆಸರಿನಲ್ಲಿ ಹೆಚ್ಚುವರಿ ಅಕ್ಷರ ಇರುವ ಲಿಂಕ್ ಅನುಮಾನಾಸ್ಪದ, ಲೋಗೋ ಇದ್ದರೂ.",
                ),
                5,
            ),
            (
                "avoid-suspicious-downloads",
                ("Avoid suspicious downloads", "संदिग्ध डाउनलोड से बचें", "ಸಂದೇಹಾಸ್ಪದ ಡೌನ್‌ಲೋಡ್‌ಗಳನ್ನು ತಪ್ಪಿಸಿ"),
                ("Install apps only from a trusted official store.", "ऐप भरोसेमंद आधिकारिक स्टोर से ही इंस्टॉल करें।", "ನಂಬಿಕೆಯ ಅಧಿಕೃತ ಸ್ಟೋರ್‌ನಿಂದ ಮಾತ್ರ ಆ್ಯಪ್ ಸ್ಥಾಪಿಸಿ."),
                (
                    "An unknown file or app can harm your phone or expose information.\n\nSteps:\n1. Do not install an app from a message, pop-up or unknown website.\n2. Use the official app store and check the app name and publisher.\n3. If a browser warns you about a download, cancel it and ask a trusted person.\n\nExample: A caller who asks you to install a screen-sharing app to “fix” your bank account is not a safe helper.",
                    "अनजान फ़ाइल या ऐप फ़ोन को नुकसान पहुँचा सकता है या जानकारी उजागर कर सकता है।\n\nकदम:\n1. संदेश, पॉप-अप या अनजान वेबसाइट से ऐप इंस्टॉल न करें।\n2. आधिकारिक ऐप स्टोर में ऐप का नाम और प्रकाशक जाँचें।\n3. ब्राउज़र डाउनलोड के बारे में चेतावनी दे तो रद्द करें और भरोसेमंद व्यक्ति से पूछें।\n\nउदाहरण: बैंक खाता “ठीक” करने के लिए स्क्रीन साझा करने वाला ऐप इंस्टॉल करने को कहने वाला कॉल सुरक्षित मदद नहीं है।",
                    "ಅಪರಿಚಿತ ಫೈಲ್ ಅಥವಾ ಆ್ಯಪ್ ಫೋನ್‌ಗೆ ಹಾನಿ ಮಾಡಬಹುದು ಅಥವಾ ಮಾಹಿತಿಯನ್ನು ಬಹಿರಂಗಪಡಿಸಬಹುದು.\n\nಹಂತಗಳು:\n1. ಸಂದೇಶ, ಪಾಪ್-ಅಪ್ ಅಥವಾ ಅಪರಿಚಿತ ವೆಬ್‌ಸೈಟ್‌ನಿಂದ ಆ್ಯಪ್ ಸ್ಥಾಪಿಸಬೇಡಿ.\n2. ಅಧಿಕೃತ ಆ್ಯಪ್ ಸ್ಟೋರ್‌ನಲ್ಲಿ ಹೆಸರು ಮತ್ತು ಪ್ರಕಾಶಕರನ್ನು ಪರಿಶೀಲಿಸಿ.\n3. ಬ್ರೌಸರ್ ಡೌನ್‌ಲೋಡ್ ಬಗ್ಗೆ ಎಚ್ಚರಿಸಿದರೆ ರದ್ದುಮಾಡಿ ನಂಬಿಕೆಯ ವ್ಯಕ್ತಿಯನ್ನು ಕೇಳಿ.\n\nಉದಾಹರಣೆ: ಬ್ಯಾಂಕ್ ಖಾತೆ “ಸರಿಪಡಿಸಲು” ಪರದೆ ಹಂಚುವ ಆ್ಯಪ್ ಸ್ಥಾಪಿಸಿ ಎನ್ನುವ ಕರೆ ಸುರಕ್ಷಿತ ಸಹಾಯವಲ್ಲ.",
                ),
                5,
            ),
            (
                "identify-online-scams",
                ("Identify common online scams", "आम ऑनलाइन धोखाधड़ी पहचानें", "ಸಾಮಾನ್ಯ ಆನ್‌ಲೈನ್ ವಂಚನೆಗಳನ್ನು ಗುರುತಿಸಿ"),
                ("Unexpected prizes and urgent requests deserve a careful check.", "अनपेक्षित इनाम और तुरंत माँग की सावधानी से जाँच करें।", "ಅನಿರೀಕ್ಷಿತ ಬಹುಮಾನ ಮತ್ತು ತುರ್ತು ಬೇಡಿಕೆಗಳನ್ನು ಎಚ್ಚರಿಕೆಯಿಂದ ಪರಿಶೀಲಿಸಿ."),
                (
                    "Scams often use urgency, secrecy or a promise of easy money.\n\nSteps:\n1. Pause if someone asks for a fee to release a prize, job or parcel.\n2. Check the story with the real organization using details you find yourself.\n3. Do not send money or personal documents to an unknown person.\n\nExample: A message says you won a prize but must pay a small fee first. Do not pay; verify it independently.",
                    "धोखाधड़ी में अक्सर जल्दबाज़ी, गोपनीयता या आसान पैसे का वादा होता है।\n\nकदम:\n1. इनाम, नौकरी या पार्सल देने के लिए शुल्क माँगा जाए तो रुकें।\n2. खुद खोजे संपर्क से असली संस्था के साथ बात जाँचें।\n3. अनजान व्यक्ति को पैसे या निजी दस्तावेज़ न भेजें।\n\nउदाहरण: संदेश कहे कि इनाम पाने के लिए पहले छोटी फीस दें। भुगतान न करें; अलग से जाँचें।",
                    "ವಂಚನೆಗಳಲ್ಲಿ ಸಾಮಾನ್ಯವಾಗಿ ಆತುರ, ರಹಸ್ಯ ಅಥವಾ ಸುಲಭ ಹಣದ ಭರವಸೆ ಇರುತ್ತದೆ.\n\nಹಂತಗಳು:\n1. ಬಹುಮಾನ, ಕೆಲಸ ಅಥವಾ ಪಾರ್ಸೆಲ್ ಬಿಡುಗಡೆಗೆ ಶುಲ್ಕ ಕೇಳಿದರೆ ನಿಲ್ಲಿ.\n2. ನೀವೇ ಹುಡುಕಿದ ಸಂಪರ್ಕದ ಮೂಲಕ ನಿಜವಾದ ಸಂಸ್ಥೆಯೊಂದಿಗೆ ಪರಿಶೀಲಿಸಿ.\n3. ಅಪರಿಚಿತರಿಗೆ ಹಣ ಅಥವಾ ಖಾಸಗಿ ದಾಖಲೆ ಕಳುಹಿಸಬೇಡಿ.\n\nಉದಾಹರಣೆ: ಬಹುಮಾನ ಪಡೆಯಲು ಮೊದಲು ಸಣ್ಣ ಶುಲ್ಕ ಪಾವತಿಸಿ ಎನ್ನುವ ಸಂದೇಶ ಬಂದರೆ ಪಾವತಿಸಬೇಡಿ; ಸ್ವತಂತ್ರವಾಗಿ ಪರಿಶೀಲಿಸಿ.",
                ),
                5,
            ),
            (
                "protect-personal-information",
                ("Protect personal information", "निजी जानकारी सुरक्षित रखें", "ಖಾಸಗಿ ಮಾಹಿತಿಯನ್ನು ರಕ್ಷಿಸಿ"),
                ("Share only the information needed with a service you trust.", "भरोसेमंद सेवा को केवल ज़रूरी जानकारी दें।", "ನಂಬಿಕೆಯ ಸೇವೆಗೆ ಅಗತ್ಯವಿರುವ ಮಾಹಿತಿಯನ್ನು ಮಾತ್ರ ನೀಡಿ."),
                (
                    "Your address, identity documents, bank details and passwords can be misused.\n\nSteps:\n1. Ask why an app or person needs each detail before sharing it.\n2. Use privacy settings and a phone lock; do not leave your phone unlocked with strangers.\n3. Keep copies of identity and bank documents private and send them only when necessary.\n\nExample: A game asking for your bank password has no good reason to receive it. Do not enter it.",
                    "पता, पहचान दस्तावेज़, बैंक जानकारी और पासवर्ड का गलत उपयोग हो सकता है।\n\nकदम:\n1. जानकारी साझा करने से पहले पूछें कि ऐप या व्यक्ति को इसकी ज़रूरत क्यों है।\n2. गोपनीयता सेटिंग और फ़ोन लॉक इस्तेमाल करें; अनजान व्यक्ति के पास खुला फ़ोन न छोड़ें।\n3. पहचान और बैंक दस्तावेज़ निजी रखें और ज़रूरत पर ही भेजें।\n\nउदाहरण: खेल ऐप को बैंक पासवर्ड की ज़रूरत नहीं है। उसे न लिखें।",
                    "ನಿಮ್ಮ ವಿಳಾಸ, ಗುರುತಿನ ದಾಖಲೆಗಳು, ಬ್ಯಾಂಕ್ ವಿವರಗಳು ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ದುರುಪಯೋಗವಾಗಬಹುದು.\n\nಹಂತಗಳು:\n1. ವಿವರ ಹಂಚುವ ಮೊದಲು ಆ್ಯಪ್ ಅಥವಾ ವ್ಯಕ್ತಿಗೆ ಅದು ಏಕೆ ಬೇಕು ಎಂದು ಕೇಳಿ.\n2. ಗೌಪ್ಯತೆ ಸೆಟ್ಟಿಂಗ್ ಮತ್ತು ಫೋನ್ ಲಾಕ್ ಬಳಸಿ; ಅಪರಿಚಿತರ ಬಳಿ ಅನ್‌ಲಾಕ್ ಫೋನ್ ಬಿಡಬೇಡಿ.\n3. ಗುರುತು ಮತ್ತು ಬ್ಯಾಂಕ್ ದಾಖಲೆಗಳನ್ನು ಖಾಸಗಿಯಾಗಿ ಇಡಿ; ಅಗತ್ಯವಿದ್ದಾಗ ಮಾತ್ರ ಕಳುಹಿಸಿ.\n\nಉದಾಹರಣೆ: ಆಟದ ಆ್ಯಪ್‌ಗೆ ಬ್ಯಾಂಕ್ ಪಾಸ್‌ವರ್ಡ್ ಬೇಕಾಗಿಲ್ಲ. ಅದನ್ನು ನಮೂದಿಸಬೇಡಿ.",
                ),
                5,
            ),
            (
                "report-cyber-fraud",
                ("Get help after cyber fraud", "साइबर धोखाधड़ी के बाद मदद लें", "ಸೈಬರ್ ವಂಚನೆಯಾದರೆ ನೆರವು ಪಡೆಯಿರಿ"),
                ("Act quickly and contact your bank through an official channel.", "जल्दी कदम उठाएँ और बैंक के आधिकारिक माध्यम से संपर्क करें।", "ತ್ವರಿತವಾಗಿ ಕ್ರಮ ಕೈಗೊಂಡು ಅಧಿಕೃತ ಮಾರ್ಗದಲ್ಲಿ ಬ್ಯಾಂಕ್ ಸಂಪರ್ಕಿಸಿ."),
                (
                    "If you think money or account access is at risk, ask for help promptly.\n\nSteps:\n1. Contact your bank using the number on your card or its official website; ask how to secure the account.\n2. Save transaction details and messages, but do not forward private codes.\n3. Report the incident through a government cybercrime channel reached independently, or ask local police for help.\n\nExample: If you approved a payment by mistake, tell the bank immediately. Do not pay a stranger who promises to recover the money.",
                    "खाते या पैसे को खतरा लगे तो जल्दी मदद लें।\n\nकदम:\n1. कार्ड या आधिकारिक वेबसाइट पर दिए नंबर से बैंक को कॉल करें और खाता सुरक्षित करने का तरीका पूछें।\n2. लेन-देन जानकारी और संदेश सुरक्षित रखें, लेकिन निजी कोड आगे न भेजें।\n3. सरकारी साइबर अपराध माध्यम खुद खोजकर रिपोर्ट करें या स्थानीय पुलिस से मदद लें।\n\nउदाहरण: गलती से भुगतान मंज़ूर हो गया हो तो तुरंत बैंक को बताएँ। पैसे वापस दिलाने का वादा करने वाले अनजान व्यक्ति को भुगतान न करें।",
                    "ಖಾತೆ ಅಥವಾ ಹಣಕ್ಕೆ ಅಪಾಯವಿದೆ ಎಂದು ಅನಿಸಿದರೆ ತಕ್ಷಣ ನೆರವು ಕೇಳಿ.\n\nಹಂತಗಳು:\n1. ಕಾರ್ಡ್ ಅಥವಾ ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್‌ನಲ್ಲಿರುವ ಸಂಖ್ಯೆಗೆ ಬ್ಯಾಂಕ್ ಕರೆ ಮಾಡಿ ಖಾತೆ ಸುರಕ್ಷಿತಗೊಳಿಸುವುದನ್ನು ಕೇಳಿ.\n2. ವಹಿವಾಟಿನ ವಿವರ ಮತ್ತು ಸಂದೇಶಗಳನ್ನು ಉಳಿಸಿ; ಖಾಸಗಿ ಕೋಡ್‌ಗಳನ್ನು ಮುಂದೆ ಕಳುಹಿಸಬೇಡಿ.\n3. ಸರ್ಕಾರಿ ಸೈಬರ್ ಅಪರಾಧ ಮಾರ್ಗವನ್ನು ನೀವೇ ಹುಡುಕಿ ವರದಿ ಮಾಡಿ ಅಥವಾ ಸ್ಥಳೀಯ ಪೊಲೀಸರ ನೆರವು ಪಡೆಯಿರಿ.\n\nಉದಾಹರಣೆ: ತಪ್ಪಾಗಿ ಪಾವತಿ ಅನುಮೋದಿಸಿದರೆ ತಕ್ಷಣ ಬ್ಯಾಂಕ್‌ಗೆ ತಿಳಿಸಿ. ಹಣ ಮರಳಿ ತರುತ್ತೇವೆ ಎನ್ನುವ ಅಪರಿಚಿತರಿಗೆ ಪಾವತಿಸಬೇಡಿ.",
                ),
                6,
            ),
        ],
    },
    {
        "slug": "government-digital-services",
        "category": "government-services",
        "title": ("Government Digital Services", "सरकारी डिजिटल सेवाएँ", "ಸರ್ಕಾರಿ ಡಿಜಿಟಲ್ ಸೇವೆಗಳು"),
        "description": (
            "Learn about official digital services and protect your documents.",
            "आधिकारिक डिजिटल सेवाएँ समझें और दस्तावेज़ सुरक्षित रखें।",
            "ಅಧಿಕೃತ ಡಿಜಿಟಲ್ ಸೇವೆಗಳನ್ನು ತಿಳಿದು ದಾಖಲೆಗಳನ್ನು ಸುರಕ್ಷಿತವಾಗಿಡಿ.",
        ),
        "lessons": [
            (
                "understand-digilocker",
                ("Understand DigiLocker", "DigiLocker को समझें", "DigiLocker ತಿಳಿಯಿರಿ"),
                ("DigiLocker helps people access eligible digital documents.", "DigiLocker से योग्य डिजिटल दस्तावेज़ देखे जा सकते हैं।", "DigiLocker ಅರ್ಹ ಡಿಜಿಟಲ್ ದಾಖಲೆಗಳನ್ನು ಪಡೆಯಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ."),
                (
                    "DigiLocker is a government digital document service. Available documents depend on the issuing department.\n\nSteps:\n1. Open the official app store or reach the official DigiLocker website independently.\n2. Check the service name and publisher before signing in.\n3. Read each screen and keep your password and OTP private.\n\nExample: If a message asks you to send an OTP to “unlock DigiLocker,” do not reply. Open the official service yourself.",
                    "DigiLocker सरकारी डिजिटल दस्तावेज़ सेवा है। कौन-से दस्तावेज़ मिलेंगे, यह जारी करने वाले विभाग पर निर्भर है।\n\nकदम:\n1. आधिकारिक ऐप स्टोर खोलें या DigiLocker की आधिकारिक वेबसाइट खुद खोजें।\n2. साइन-इन से पहले सेवा का नाम और प्रकाशक जाँचें।\n3. हर स्क्रीन पढ़ें और पासवर्ड व OTP निजी रखें।\n\nउदाहरण: संदेश “DigiLocker खोलने” के लिए OTP भेजने को कहे तो जवाब न दें। आधिकारिक सेवा खुद खोलें।",
                    "DigiLocker ಒಂದು ಸರ್ಕಾರಿ ಡಿಜಿಟಲ್ ದಾಖಲೆ ಸೇವೆ. ಲಭ್ಯವಿರುವ ದಾಖಲೆಗಳು ಅವನ್ನು ನೀಡುವ ಇಲಾಖೆಯ ಮೇಲೆ ಅವಲಂಬಿತವಾಗಿವೆ.\n\nಹಂತಗಳು:\n1. ಅಧಿಕೃತ ಆ್ಯಪ್ ಸ್ಟೋರ್ ತೆರೆಯಿರಿ ಅಥವಾ DigiLocker ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್ ಅನ್ನು ನೀವೇ ಹುಡುಕಿ.\n2. ಸೈನ್-ಇನ್ ಮಾಡುವ ಮೊದಲು ಸೇವೆಯ ಹೆಸರು ಮತ್ತು ಪ್ರಕಾಶಕರನ್ನು ಪರಿಶೀಲಿಸಿ.\n3. ಪ್ರತಿ ಪರದೆಯನ್ನು ಓದಿ, ಪಾಸ್‌ವರ್ಡ್ ಮತ್ತು OTP ಖಾಸಗಿಯಾಗಿ ಇಡಿ.\n\nಉದಾಹರಣೆ: “DigiLocker ತೆರೆಯಲು” OTP ಕಳುಹಿಸಿ ಎನ್ನುವ ಸಂದೇಶಕ್ಕೆ ಉತ್ತರಿಸಬೇಡಿ. ಅಧಿಕೃತ ಸೇವೆಯನ್ನು ನೀವೇ ತೆರೆಯಿರಿ.",
                ),
                5,
            ),
            (
                "understand-umang",
                ("Understand UMANG", "UMANG को समझें", "UMANG ತಿಳಿಯಿರಿ"),
                ("UMANG provides access to participating government services.", "UMANG में भाग लेने वाली सरकारी सेवाएँ मिलती हैं।", "UMANG ನಲ್ಲಿ ಭಾಗವಹಿಸುವ ಸರ್ಕಾರಿ ಸೇವೆಗಳನ್ನು ಪಡೆಯಬಹುದು."),
                (
                    "UMANG brings participating central and state services together. Not every service is available to every person.\n\nSteps:\n1. Find UMANG from an official app store or an official government source.\n2. Check the publisher and read the service description.\n3. Choose only the service you need and review its requirements before submitting anything.\n\nExample: A text promising a pension payment through an unknown UMANG link is not proof of a real benefit.",
                    "UMANG में केंद्र और राज्य की भाग लेने वाली सेवाएँ मिलती हैं। हर सेवा हर व्यक्ति के लिए उपलब्ध नहीं होती।\n\nकदम:\n1. UMANG को आधिकारिक ऐप स्टोर या सरकारी स्रोत से खोजें।\n2. प्रकाशक जाँचें और सेवा का विवरण पढ़ें।\n3. केवल ज़रूरी सेवा चुनें और कुछ भेजने से पहले उसकी शर्तें देखें।\n\nउदाहरण: अनजान UMANG लिंक से पेंशन मिलने का संदेश असली लाभ का प्रमाण नहीं है।",
                    "UMANG ಕೇಂದ್ರ ಮತ್ತು ರಾಜ್ಯದ ಭಾಗವಹಿಸುವ ಸೇವೆಗಳನ್ನು ಒಟ್ಟುಗೂಡಿಸುತ್ತದೆ. ಪ್ರತಿಯೊಂದು ಸೇವೆಯೂ ಎಲ್ಲರಿಗೂ ಲಭ್ಯವಿರುವುದಿಲ್ಲ.\n\nಹಂತಗಳು:\n1. ಅಧಿಕೃತ ಆ್ಯಪ್ ಸ್ಟೋರ್ ಅಥವಾ ಸರ್ಕಾರಿ ಮೂಲದಿಂದ UMANG ಹುಡುಕಿ.\n2. ಪ್ರಕಾಶಕರನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಸೇವೆಯ ವಿವರಣೆ ಓದಿ.\n3. ಅಗತ್ಯವಿರುವ ಸೇವೆಯನ್ನೇ ಆರಿಸಿ, ಏನನ್ನಾದರೂ ಸಲ್ಲಿಸುವ ಮೊದಲು ಅವಶ್ಯಕತೆಗಳನ್ನು ನೋಡಿ.\n\nಉದಾಹರಣೆ: ಅಪರಿಚಿತ UMANG ಲಿಂಕ್ ಮೂಲಕ ಪಿಂಚಣಿ ಬರುತ್ತದೆ ಎನ್ನುವ ಸಂದೇಶ ನಿಜವಾದ ಪ್ರಯೋಜನದ ಸಾಕ್ಷಿಯಲ್ಲ.",
                ),
                5,
            ),
            (
                "find-official-government-sites",
                ("Find official government websites", "सरकारी वेबसाइट की पुष्टि करें", "ಅಧಿಕೃತ ಸರ್ಕಾರಿ ವೆಬ್‌ಸೈಟ್ ಹುಡುಕಿ"),
                ("Reach a service independently and check its full address.", "सेवा खुद खोलें और पूरा पता जाँचें।", "ಸೇವೆಯನ್ನು ನೀವೇ ತೆರೆಯಿರಿ ಮತ್ತು ಪೂರ್ಣ ವಿಳಾಸ ಪರಿಶೀಲಿಸಿ."),
                (
                    "A page may copy a government logo. Check where the page came from before entering details.\n\nSteps:\n1. Start from a government department's known official source or its official app.\n2. Read the full website address and check for misspellings or extra words.\n3. Do not enter identity or bank details on a page reached through an unexpected message.\n\nExample: Search for a department's official contact page separately rather than trusting a message that says “verify now.”",
                    "वेबसाइट सरकारी लोगो की नकल कर सकती है। जानकारी देने से पहले पता जाँचें।\n\nकदम:\n1. विभाग के जाने-पहचाने आधिकारिक स्रोत या ऐप से शुरुआत करें।\n2. पूरा वेबसाइट पता पढ़ें और गलत वर्तनी या अतिरिक्त शब्द देखें।\n3. अनपेक्षित संदेश से खुले पेज पर पहचान या बैंक जानकारी न भरें।\n\nउदाहरण: “अभी पुष्टि करें” वाले संदेश पर भरोसा करने के बजाय विभाग का आधिकारिक संपर्क पेज अलग से खोजें।",
                    "ವೆಬ್‌ಪುಟ ಸರ್ಕಾರಿ ಲೋಗೋವನ್ನು ನಕಲಿಸಿರಬಹುದು. ವಿವರ ನಮೂದಿಸುವ ಮೊದಲು ಪುಟ ಎಲ್ಲಿಂದ ಬಂದಿದೆ ನೋಡಿ.\n\nಹಂತಗಳು:\n1. ಇಲಾಖೆಯ ಪರಿಚಿತ ಅಧಿಕೃತ ಮೂಲ ಅಥವಾ ಆ್ಯಪ್‌ನಿಂದ ಪ್ರಾರಂಭಿಸಿ.\n2. ಪೂರ್ಣ ವೆಬ್ ವಿಳಾಸ ಓದಿ; ತಪ್ಪು ಅಕ್ಷರ ಅಥವಾ ಹೆಚ್ಚುವರಿ ಪದಗಳಿವೆಯೇ ನೋಡಿ.\n3. ಅನಿರೀಕ್ಷಿತ ಸಂದೇಶದಿಂದ ತೆರೆದ ಪುಟದಲ್ಲಿ ಗುರುತು ಅಥವಾ ಬ್ಯಾಂಕ್ ವಿವರ ನಮೂದಿಸಬೇಡಿ.\n\nಉದಾಹರಣೆ: “ಈಗ ಪರಿಶೀಲಿಸಿ” ಎನ್ನುವ ಸಂದೇಶ ನಂಬುವ ಬದಲು ಇಲಾಖೆಯ ಅಧಿಕೃತ ಸಂಪರ್ಕ ಪುಟವನ್ನು ಪ್ರತ್ಯೇಕವಾಗಿ ಹುಡುಕಿ.",
                ),
                5,
            ),
            (
                "understand-online-services",
                ("Understand an online government service", "ऑनलाइन सरकारी सेवा समझें", "ಆನ್‌ಲೈನ್ ಸರ್ಕಾರಿ ಸೇವೆ ತಿಳಿಯಿರಿ"),
                ("Read the service steps and requirements before you begin.", "शुरू करने से पहले सेवा के कदम और शर्तें पढ़ें।", "ಪ್ರಾರಂಭಿಸುವ ಮೊದಲು ಸೇವೆಯ ಹಂತಗಳು ಮತ್ತು ಅವಶ್ಯಕತೆಗಳನ್ನು ಓದಿ."),
                (
                    "Online services may ask for forms or documents. Submitting a form is not the same as approval.\n\nSteps:\n1. Read the service description, eligibility and document list.\n2. Check the details before submitting; save any official reference number privately.\n3. Use the service's official status page to check the result. Ask the department if the status is unclear.\n\nExample: A submitted application may still need review. Do not assume it is approved until the official service confirms it.",
                    "ऑनलाइन सेवा फ़ॉर्म या दस्तावेज़ माँग सकती है। फ़ॉर्म भेजना मंज़ूरी मिलने जैसा नहीं है।\n\nकदम:\n1. सेवा का विवरण, पात्रता और दस्तावेज़ सूची पढ़ें।\n2. भेजने से पहले जानकारी जाँचें; आधिकारिक संदर्भ नंबर निजी रूप से रखें।\n3. स्थिति देखने के लिए सेवा का आधिकारिक पेज खोलें। अस्पष्ट हो तो विभाग से पूछें।\n\nउदाहरण: भेजे गए आवेदन की जाँच बाकी हो सकती है। आधिकारिक पुष्टि से पहले उसे मंज़ूर न मानें।",
                    "ಆನ್‌ಲೈನ್ ಸೇವೆಗಳು ಫಾರ್ಮ್ ಅಥವಾ ದಾಖಲೆಗಳನ್ನು ಕೇಳಬಹುದು. ಫಾರ್ಮ್ ಸಲ್ಲಿಸುವುದೇ ಅನುಮೋದನೆ ಎಂದಲ್ಲ.\n\nಹಂತಗಳು:\n1. ಸೇವೆಯ ವಿವರಣೆ, ಅರ್ಹತೆ ಮತ್ತು ದಾಖಲೆಗಳ ಪಟ್ಟಿಯನ್ನು ಓದಿ.\n2. ಸಲ್ಲಿಸುವ ಮೊದಲು ವಿವರ ಪರಿಶೀಲಿಸಿ; ಅಧಿಕೃತ ಉಲ್ಲೇಖ ಸಂಖ್ಯೆಯನ್ನು ಖಾಸಗಿಯಾಗಿ ಉಳಿಸಿ.\n3. ಫಲಿತಾಂಶಕ್ಕಾಗಿ ಸೇವೆಯ ಅಧಿಕೃತ ಸ್ಥಿತಿ ಪುಟ ಬಳಸಿ. ಸ್ಪಷ್ಟವಿಲ್ಲದಿದ್ದರೆ ಇಲಾಖೆಯನ್ನು ಕೇಳಿ.\n\nಉದಾಹರಣೆ: ಸಲ್ಲಿಸಿದ ಅರ್ಜಿಗೆ ಇನ್ನೂ ಪರಿಶೀಲನೆ ಬೇಕಿರಬಹುದು. ಅಧಿಕೃತ ಸೇವೆ ದೃಢೀಕರಿಸುವವರೆಗೆ ಅನುಮೋದನೆ ಎಂದು ಭಾವಿಸಬೇಡಿ.",
                ),
                6,
            ),
            (
                "handle-documents-safely",
                ("Handle digital documents safely", "डिजिटल दस्तावेज़ सुरक्षित रखें", "ಡಿಜಿಟಲ್ ದಾಖಲೆಗಳನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಬಳಸಿ"),
                ("Keep document copies private and share only when needed.", "दस्तावेज़ की कॉपी निजी रखें और ज़रूरत पर ही साझा करें।", "ದಾಖಲೆಗಳ ಪ್ರತಿಗಳನ್ನು ಖಾಸಗಿಯಾಗಿ ಇಟ್ಟು ಅಗತ್ಯವಿದ್ದಾಗ ಮಾತ್ರ ಹಂಚಿಕೊಳ್ಳಿ."),
                (
                    "Digital documents can contain identity, address or financial details.\n\nSteps:\n1. Use a phone lock and avoid leaving documents open on a shared device.\n2. Check the recipient and purpose before attaching a file.\n3. Sign out of a shared computer and remove downloaded copies you no longer need.\n\nExample: Before sending an identity document, ask whether the full document is required and whether a safer official upload is available.",
                    "डिजिटल दस्तावेज़ में पहचान, पता या आर्थिक जानकारी हो सकती है।\n\nकदम:\n1. फ़ोन लॉक रखें और साझा डिवाइस पर दस्तावेज़ खुला न छोड़ें।\n2. फ़ाइल जोड़ने से पहले प्राप्तकर्ता और कारण जाँचें।\n3. साझा कंप्यूटर से साइन-आउट करें और अनावश्यक डाउनलोड कॉपी हटाएँ।\n\nउदाहरण: पहचान दस्तावेज़ भेजने से पहले पूछें कि पूरा दस्तावेज़ ज़रूरी है या सुरक्षित आधिकारिक अपलोड उपलब्ध है।",
                    "ಡಿಜಿಟಲ್ ದಾಖಲೆಗಳಲ್ಲಿ ಗುರುತು, ವಿಳಾಸ ಅಥವಾ ಹಣಕಾಸು ವಿವರಗಳಿರಬಹುದು.\n\nಹಂತಗಳು:\n1. ಫೋನ್ ಲಾಕ್ ಬಳಸಿ; ಹಂಚಿದ ಸಾಧನದಲ್ಲಿ ದಾಖಲೆ ತೆರೆದಿಡಬೇಡಿ.\n2. ಫೈಲ್ ಸೇರಿಸುವ ಮೊದಲು ಸ್ವೀಕರಿಸುವವರು ಮತ್ತು ಕಾರಣ ಪರಿಶೀಲಿಸಿ.\n3. ಹಂಚಿದ ಕಂಪ್ಯೂಟರ್‌ನಿಂದ ಸೈನ್ ಔಟ್ ಮಾಡಿ, ಅಗತ್ಯವಿಲ್ಲದ ಡೌನ್‌ಲೋಡ್ ಪ್ರತಿಗಳನ್ನು ಅಳಿಸಿ.\n\nಉದಾಹರಣೆ: ಗುರುತಿನ ದಾಖಲೆ ಕಳುಹಿಸುವ ಮೊದಲು ಪೂರ್ಣ ದಾಖಲೆ ಬೇಕೇ ಮತ್ತು ಸುರಕ್ಷಿತ ಅಧಿಕೃತ ಅಪ್‌ಲೋಡ್ ಇದೆಯೇ ಎಂದು ಕೇಳಿ.",
                ),
                5,
            ),
            (
                "recognize-fake-government-sites",
                ("Recognize fake government websites", "नकली सरकारी वेबसाइट पहचानें", "ನಕಲಿ ಸರ್ಕಾರಿ ವೆಬ್‌ಸೈಟ್ ಗುರುತಿಸಿ"),
                ("A government-looking page can still be fake.", "सरकारी दिखने वाला पेज भी नकली हो सकता है।", "ಸರ್ಕಾರಿ ರೀತಿಯಲ್ಲಿ ಕಾಣುವ ಪುಟವೂ ನಕಲಿಯಾಗಿರಬಹುದು."),
                (
                    "Scammers may copy a seal, logo or service name and ask for money or identity details.\n\nSteps:\n1. Stop if a page demands an unexpected fee, OTP or password.\n2. Check the full website address using a trusted government source.\n3. Close the page and contact the department through its official contact details if unsure.\n\nExample: A page promising instant approval for a fee should be checked with the real department, not trusted because it has an official-looking logo.",
                    "धोखेबाज़ मुहर, लोगो या सेवा का नाम कॉपी करके पैसे या पहचान जानकारी माँग सकते हैं।\n\nकदम:\n1. अनपेक्षित शुल्क, OTP या पासवर्ड माँगा जाए तो रुकें।\n2. भरोसेमंद सरकारी स्रोत से पूरा वेबसाइट पता जाँचें।\n3. संदेह हो तो पेज बंद करें और आधिकारिक संपर्क से विभाग को पूछें।\n\nउदाहरण: शुल्क देकर तुरंत मंज़ूरी का वादा करने वाले पेज को असली विभाग से जाँचें; सरकारी लोगो देखकर भरोसा न करें।",
                    "ವಂಚಕರು ಮುದ್ರೆ, ಲೋಗೋ ಅಥವಾ ಸೇವೆಯ ಹೆಸರನ್ನು ನಕಲಿಸಿ ಹಣ ಅಥವಾ ಗುರುತು ವಿವರ ಕೇಳಬಹುದು.\n\nಹಂತಗಳು:\n1. ಅನಿರೀಕ್ಷಿತ ಶುಲ್ಕ, OTP ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ಕೇಳಿದರೆ ನಿಲ್ಲಿ.\n2. ನಂಬಿಕೆಯ ಸರ್ಕಾರಿ ಮೂಲದಿಂದ ಪೂರ್ಣ ವೆಬ್ ವಿಳಾಸ ಪರಿಶೀಲಿಸಿ.\n3. ಅನುಮಾನವಿದ್ದರೆ ಪುಟ ಮುಚ್ಚಿ ಅಧಿಕೃತ ಸಂಪರ್ಕ ವಿವರಗಳ ಮೂಲಕ ಇಲಾಖೆಯನ್ನು ಕೇಳಿ.\n\nಉದಾಹರಣೆ: ಶುಲ್ಕಕ್ಕೆ ತಕ್ಷಣ ಅನುಮೋದನೆ ಎನ್ನುವ ಪುಟವನ್ನು ನಿಜವಾದ ಇಲಾಖೆಯೊಂದಿಗೆ ಪರಿಶೀಲಿಸಿ; ಸರ್ಕಾರಿ ಲೋಗೋ ಇದೆ ಎಂದು ನಂಬಬೇಡಿ.",
                ),
                5,
            ),
        ],
    },
]

SIMULATION = {
    "slug": "digital-literacy-safety-quiz",
    "category": "digital-literacy",
    "title": "Digital literacy safety quiz",
    "description": "A fictional seven-question safety quiz. It never performs a real transaction.",
    "difficulty": "easy",
    "sort_order": 1,
}


def _stable_id(kind: str, slug: str, locale: str | None = None) -> UUID:
    suffix = f":{locale}" if locale else ""
    return uuid5(NAMESPACE_URL, f"elderly-companion:{kind}:{slug}{suffix}")


def _table(name: str, columns: tuple[tuple[str, sa.types.TypeEngine], ...]) -> sa.TableClause:
    return sa.table(name, *(sa.column(column, column_type) for column, column_type in columns))


def upgrade() -> None:
    categories = {
        slug: _stable_id("category", slug)
        for slug, _, _, _ in CATEGORIES
    }
    courses = {
        course["slug"]: _stable_id("course", course["slug"])
        for course in COURSES
    }
    category_table = _table(
        "learning_categories",
        (("id", sa.Uuid()), ("slug", sa.String()), ("title", sa.String()),
         ("description", sa.Text()), ("sort_order", sa.Integer())),
    )
    op.bulk_insert(
        category_table,
        [
            {
                "id": categories[slug],
                "slug": slug,
                "title": titles[0],
                "description": descriptions[0],
                "sort_order": order,
            }
            for slug, order, titles, descriptions in CATEGORIES
        ],
    )

    course_table = _table(
        "courses",
        (("id", sa.Uuid()), ("category_id", sa.Uuid()), ("slug", sa.String()),
         ("title", sa.String()), ("description", sa.Text()), ("level", sa.String()),
         ("is_published", sa.Boolean()), ("sort_order", sa.Integer())),
    )
    op.bulk_insert(
        course_table,
        [
            {
                "id": courses[course["slug"]],
                "category_id": categories[course["category"]],
                "slug": course["slug"],
                "title": course["title"][0],
                "description": course["description"][0],
                "level": "beginner",
                "is_published": True,
                "sort_order": 1,
            }
            for course in COURSES
        ],
    )

    lesson_rows: list[dict[str, object]] = []
    category_translations: list[dict[str, object]] = []
    course_translations: list[dict[str, object]] = []
    lesson_translations: list[dict[str, object]] = []
    for slug, _, titles, descriptions in CATEGORIES:
        for index, locale in enumerate(LOCALES):
            category_translations.append(
                {
                    "id": _stable_id("category-translation", slug, locale),
                    "category_id": categories[slug],
                    "locale": locale,
                    "title": titles[index],
                    "description": descriptions[index],
                }
            )
    for course in COURSES:
        for index, locale in enumerate(LOCALES):
            course_translations.append(
                {
                    "id": _stable_id("course-translation", course["slug"], locale),
                    "course_id": courses[course["slug"]],
                    "locale": locale,
                    "title": course["title"][index],
                    "description": course["description"][index],
                }
            )
        for order, lesson in enumerate(course["lessons"], start=1):
            lesson_slug, titles, summaries, contents, minutes = lesson
            lesson_id = _stable_id("lesson", f"{course['slug']}:{lesson_slug}")
            lesson_rows.append(
                {
                    "id": lesson_id,
                    "course_id": courses[course["slug"]],
                    "slug": lesson_slug,
                    "title": titles[0],
                    "summary": summaries[0],
                    "content": contents[0],
                    "estimated_minutes": minutes,
                    "sort_order": order,
                    "is_published": True,
                }
            )
            for index, locale in enumerate(LOCALES):
                lesson_translations.append(
                    {
                        "id": _stable_id("lesson-translation", f"{course['slug']}:{lesson_slug}", locale),
                        "lesson_id": lesson_id,
                        "locale": locale,
                        "title": titles[index],
                        "summary": summaries[index],
                        "content": contents[index],
                    }
                )

    op.bulk_insert(
        _table(
            "lessons",
            (("id", sa.Uuid()), ("course_id", sa.Uuid()), ("slug", sa.String()),
             ("title", sa.String()), ("summary", sa.Text()), ("content", sa.Text()),
             ("estimated_minutes", sa.Integer()), ("sort_order", sa.Integer()),
             ("is_published", sa.Boolean())),
        ),
        lesson_rows,
    )
    op.bulk_insert(
        _table(
            "learning_category_translations",
            (("id", sa.Uuid()), ("category_id", sa.Uuid()), ("locale", sa.String()),
             ("title", sa.String()), ("description", sa.Text())),
        ),
        category_translations,
    )
    op.bulk_insert(
        _table(
            "course_translations",
            (("id", sa.Uuid()), ("course_id", sa.Uuid()), ("locale", sa.String()),
             ("title", sa.String()), ("description", sa.Text())),
        ),
        course_translations,
    )
    op.bulk_insert(
        _table(
            "lesson_translations",
            (("id", sa.Uuid()), ("lesson_id", sa.Uuid()), ("locale", sa.String()),
             ("title", sa.String()), ("summary", sa.Text()), ("content", sa.Text())),
        ),
        lesson_translations,
    )
    op.bulk_insert(
        _table(
            "practice_simulations",
            (("id", sa.Uuid()), ("slug", sa.String()), ("category", sa.String()),
             ("title", sa.String()), ("description", sa.Text()), ("difficulty", sa.String()),
             ("is_published", sa.Boolean()), ("sort_order", sa.Integer())),
        ),
        [{"id": _stable_id("simulation", SIMULATION["slug"]), **SIMULATION, "is_published": True}],
    )


def downgrade() -> None:
    """Keep authored courses and any learner progress if a schema downgrade is requested."""
