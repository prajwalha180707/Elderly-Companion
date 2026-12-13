"""Publish courses for the three remaining learning topics.

Revision ID: 0012_remaining_learning_topics
Revises: 0011_expand_colour_themes
Create Date: 2026-12-13

The catalogue shipped eight topics but only five had courses, so three topic
cards pointed at an empty list. This additive migration publishes one beginner
course with four lessons for Internet and Browsing, Banking Awareness, and
Video Calling and Social Media, in English, Hindi and Kannada. It inserts
reference content only and does not touch user data.
"""

from collections.abc import Sequence
from uuid import NAMESPACE_URL, UUID, uuid5

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0012_remaining_learning_topics"
down_revision: str | None = "0011_expand_colour_themes"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

LOCALES = ("en", "hi", "kn")

COURSES = [
    {
        "slug": "internet-browsing-basics",
        "category": "internet-browsing",
        "title": (
            "Internet and Browsing",
            "इंटरनेट और ब्राउज़िंग",
            "ಇಂಟರ್ನೆಟ್ ಮತ್ತು ಬ್ರೌಸಿಂಗ್",
        ),
        "description": (
            "Open websites calmly, search for information and check an address before sharing details.",
            "वेबसाइट शांति से खोलें, जानकारी खोजें और विवरण देने से पहले पता जाँचें।",
            "ವೆಬ್‌ಸೈಟ್‌ಗಳನ್ನು ಶಾಂತವಾಗಿ ತೆರೆಯಿರಿ, ಮಾಹಿತಿ ಹುಡುಕಿ ಮತ್ತು ವಿವರ ನೀಡುವ ಮೊದಲು ವಿಳಾಸ ಪರಿಶೀಲಿಸಿ.",
        ),
        "lessons": [
            (
                "open-a-web-browser",
                ("Open a web browser", "वेब ब्राउज़र खोलें", "ವೆಬ್ ಬ್ರೌಸರ್ ತೆರೆಯಿರಿ"),
                (
                    "Find the browser app and understand the address bar.",
                    "ब्राउज़र ऐप ढूँढें और पता पट्टी समझें।",
                    "ಬ್ರೌಸರ್ ಆ್ಯಪ್ ಹುಡುಕಿ ಮತ್ತು ವಿಳಾಸ ಪಟ್ಟಿಯನ್ನು ತಿಳಿಯಿರಿ.",
                ),
                (
                    "A web browser opens websites. Common browsers are Chrome, Safari and Firefox.\n\nSteps:\n1. Find the browser app on your phone or computer and open it.\n2. Look at the long box near the top. This is the address bar.\n3. Type a website address or a few search words there, then press Go or Enter.\n\nExample: Open the browser and type a shop name to find its website. The address bar shows where you are.",
                    "वेब ब्राउज़र वेबसाइट खोलता है। आम ब्राउज़र Chrome, Safari और Firefox हैं।\n\nकदम:\n1. फ़ोन या कंप्यूटर पर ब्राउज़र ऐप ढूँढकर खोलें।\n2. ऊपर दिखने वाला लंबा बॉक्स देखें। यह पता पट्टी है।\n3. उसमें वेबसाइट का पता या कुछ खोज शब्द लिखें और Go या Enter दबाएँ।\n\nउदाहरण: ब्राउज़र खोलकर किसी दुकान का नाम लिखें। पता पट्टी बताती है कि आप कहाँ हैं।",
                    "ವೆಬ್ ಬ್ರೌಸರ್ ವೆಬ್‌ಸೈಟ್‌ಗಳನ್ನು ತೆರೆಯುತ್ತದೆ. ಸಾಮಾನ್ಯ ಬ್ರೌಸರ್‌ಗಳು Chrome, Safari ಮತ್ತು Firefox.\n\nಹಂತಗಳು:\n1. ಫೋನ್ ಅಥವಾ ಕಂಪ್ಯೂಟರ್‌ನಲ್ಲಿ ಬ್ರೌಸರ್ ಆ್ಯಪ್ ಹುಡುಕಿ ತೆರೆಯಿರಿ.\n2. ಮೇಲ್ಭಾಗದಲ್ಲಿರುವ ಉದ್ದವಾದ ಪೆಟ್ಟಿಗೆಯನ್ನು ನೋಡಿ. ಅದೇ ವಿಳಾಸ ಪಟ್ಟಿ.\n3. ಅದರಲ್ಲಿ ವೆಬ್‌ಸೈಟ್ ವಿಳಾಸ ಅಥವಾ ಕೆಲವು ಹುಡುಕು ಪದಗಳನ್ನು ಬರೆದು Go ಅಥವಾ Enter ಒತ್ತಿ.\n\nಉದಾಹರಣೆ: ಬ್ರೌಸರ್ ತೆರೆದು ಅಂಗಡಿಯ ಹೆಸರು ಬರೆಯಿರಿ. ವಿಳಾಸ ಪಟ್ಟಿ ನೀವು ಎಲ್ಲಿದ್ದೀರಿ ಎಂದು ತೋರಿಸುತ್ತದೆ.",
                ),
                4,
            ),
            (
                "search-for-information",
                ("Search for information", "जानकारी खोजें", "ಮಾಹಿತಿ ಹುಡುಕಿ"),
                (
                    "Use simple search words and choose trustworthy results.",
                    "आसान खोज शब्द लिखें और भरोसेमंद नतीजे चुनें।",
                    "ಸರಳ ಹುಡುಕು ಪದಗಳನ್ನು ಬಳಸಿ ಮತ್ತು ನಂಬಿಕೆಯ ಫಲಿತಾಂಶಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
                ),
                (
                    "A search engine finds pages that match your words.\n\nSteps:\n1. Tap the address bar and type a few clear words, such as “weather in Mysuru”.\n2. Press Go or Enter and wait for the results list.\n3. Open a result and check the website name before believing it. Look for results marked Sponsored only when you want an advertisement.\n\nExample: To find a train timetable, search for the official railway website rather than the first advertisement.",
                    "सर्च इंजन आपके शब्दों से मिलते पेज ढूँढता है।\n\nकदम:\n1. पता पट्टी दबाएँ और कुछ साफ़ शब्द लिखें, जैसे “मैसूर का मौसम”।\n2. Go या Enter दबाएँ और नतीजों की सूची का इंतज़ार करें।\n3. कोई नतीजा खोलें और मानने से पहले वेबसाइट का नाम जाँचें। जो नतीजे Sponsored लिखे हों, उन्हें तभी खोलें जब आप विज्ञापन चाहते हों।\n\nउदाहरण: ट्रेन का समय देखने के लिए पहले विज्ञापन के बजाय रेलवे की आधिकारिक वेबसाइट खोजें।",
                    "ಸರ್ಚ್ ಎಂಜಿನ್ ನಿಮ್ಮ ಪದಗಳಿಗೆ ಹೊಂದುವ ಪುಟಗಳನ್ನು ಹುಡುಕುತ್ತದೆ.\n\nಹಂತಗಳು:\n1. ವಿಳಾಸ ಪಟ್ಟಿಯನ್ನು ಒತ್ತಿ ಕೆಲವು ಸ್ಪಷ್ಟ ಪದಗಳನ್ನು ಬರೆಯಿರಿ, ಉದಾಹರಣೆಗೆ “ಮೈಸೂರಿನ ಹವಾಮಾನ”.\n2. Go ಅಥವಾ Enter ಒತ್ತಿ ಫಲಿತಾಂಶಗಳ ಪಟ್ಟಿಗೆ ಕಾಯಿರಿ.\n3. ಒಂದು ಫಲಿತಾಂಶ ತೆರೆದು ನಂಬುವ ಮೊದಲು ವೆಬ್‌ಸೈಟ್ ಹೆಸರು ಪರಿಶೀಲಿಸಿ. Sponsored ಎಂದು ಬರೆದ ಫಲಿತಾಂಶಗಳನ್ನು ಜಾಹೀರಾತು ಬೇಕಾದಾಗ ಮಾತ್ರ ತೆರೆಯಿರಿ.\n\nಉದಾಹರಣೆ: ರೈಲು ಸಮಯ ನೋಡಲು ಮೊದಲ ಜಾಹೀರಾತಿನ ಬದಲು ರೈಲ್ವೆಯ ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್ ಹುಡುಕಿ.",
                ),
                4,
            ),
            (
                "check-a-website-address",
                ("Check a website address", "वेबसाइट का पता जाँचें", "ವೆಬ್‌ಸೈಟ್ ವಿಳಾಸ ಪರಿಶೀಲಿಸಿ"),
                (
                    "Read the full address before entering personal details.",
                    "निजी जानकारी भरने से पहले पूरा पता पढ़ें।",
                    "ಖಾಸಗಿ ವಿವರ ನಮೂದಿಸುವ ಮೊದಲು ಪೂರ್ಣ ವಿಳಾಸ ಓದಿ.",
                ),
                (
                    "A fake website can copy a familiar logo. The address bar is the safer clue.\n\nSteps:\n1. Look at the full address, not only the logo or page colours.\n2. Check the spelling carefully. A small change such as an extra word can mean a different site.\n3. Open important services from an app you installed or an address you already trust. A padlock alone does not prove a site is official.\n\nExample: If a message link says your bank account is blocked, do not use it. Open the bank app instead.",
                    "नकली वेबसाइट जाना-पहचाना लोगो नकल कर सकती है। पता पट्टी अधिक भरोसेमंद संकेत है।\n\nकदम:\n1. केवल लोगो या रंग न देखें; पूरा पता देखें।\n2. वर्तनी ध्यान से जाँचें। एक अतिरिक्त शब्द का मतलब दूसरी साइट हो सकता है।\n3. ज़रूरी सेवाएँ उसी ऐप से खोलें जिसे आपने इंस्टॉल किया है या जिस पते पर आप पहले से भरोसा करते हैं। ताला (padlock) दिखना अकेले साइट के आधिकारिक होने का सबूत नहीं है।\n\nउदाहरण: संदेश का लिंक कहे कि बैंक खाता बंद हो गया है, तो उसे न खोलें। बैंक ऐप खोलें।",
                    "ನಕಲಿ ವೆಬ್‌ಸೈಟ್ ಪರಿಚಿತ ಲೋಗೋವನ್ನು ನಕಲಿಸಬಹುದು. ವಿಳಾಸ ಪಟ್ಟಿ ಹೆಚ್ಚು ನಂಬಲರ್ಹ ಸುಳಿವು.\n\nಹಂತಗಳು:\n1. ಲೋಗೋ ಅಥವಾ ಬಣ್ಣಗಳನ್ನು ಮಾತ್ರ ನೋಡದೆ ಪೂರ್ಣ ವಿಳಾಸ ನೋಡಿ.\n2. ಕಾಗುಣಿತವನ್ನು ಎಚ್ಚರಿಕೆಯಿಂದ ಪರಿಶೀಲಿಸಿ. ಒಂದು ಹೆಚ್ಚುವರಿ ಪದ ಬೇರೆ ತಾಣವನ್ನು ಸೂಚಿಸಬಹುದು.\n3. ಮುಖ್ಯ ಸೇವೆಗಳನ್ನು ನೀವು ಸ್ಥಾಪಿಸಿದ ಆ್ಯಪ್ ಅಥವಾ ಈಗಾಗಲೇ ನಂಬುವ ವಿಳಾಸದಿಂದ ತೆರೆಯಿರಿ. ಬೀಗದ ಗುರುತು ಮಾತ್ರ ಅಧಿಕೃತತೆಯ ಸಾಕ್ಷಿ ಅಲ್ಲ.\n\nಉದಾಹರಣೆ: ಬ್ಯಾಂಕ್ ಖಾತೆ ಬಂದ್ ಆಗಿದೆ ಎಂದು ಸಂದೇಶದ ಲಿಂಕ್ ಹೇಳಿದರೆ ಅದನ್ನು ತೆರೆಯಬೇಡಿ. ಬ್ಯಾಂಕ್ ಆ್ಯಪ್ ತೆರೆಯಿರಿ.",
                ),
                5,
            ),
            (
                "stay-safe-on-public-wifi",
                ("Use public Wi-Fi safely", "सार्वजनिक वाई-फ़ाई सुरक्षित ढंग से इस्तेमाल करें", "ಸಾರ್ವಜನಿಕ ವೈ-ಫೈ ಸುರಕ್ಷಿತವಾಗಿ ಬಳಸಿ"),
                (
                    "Avoid private details on shared Wi-Fi.",
                    "साझा वाई-फ़ाई पर निजी जानकारी न भरें।",
                    "ಹಂಚಿಕೊಂಡ ವೈ-ಫೈನಲ್ಲಿ ಖಾಸಗಿ ವಿವರ ನಮೂದಿಸಬೇಡಿ.",
                ),
                (
                    "Public Wi-Fi is shared with strangers, so treat it carefully.\n\nSteps:\n1. Ask the staff for the exact network name instead of joining any open network.\n2. Avoid banking, UPI or password entry on public Wi-Fi. Use your mobile data for those tasks.\n3. Log out of websites when you finish and turn off Wi-Fi before you leave.\n\nExample: In a café, read the news on Wi-Fi but use mobile data to check your bank balance.",
                    "सार्वजनिक वाई-फ़ाई अजनबियों के साथ साझा होता है, इसलिए सावधानी रखें।\n\nकदम:\n1. कोई भी खुला नेटवर्क चुनने के बजाय कर्मचारी से सही नेटवर्क नाम पूछें।\n2. सार्वजनिक वाई-फ़ाई पर बैंकिंग, UPI या पासवर्ड न भरें। इन कामों के लिए मोबाइल डेटा इस्तेमाल करें।\n3. काम खत्म होने पर वेबसाइट से लॉग आउट करें और जाने से पहले वाई-फ़ाई बंद करें।\n\nउदाहरण: कैफ़े में वाई-फ़ाई पर समाचार पढ़ें, लेकिन बैंक का बैलेंस देखने के लिए मोबाइल डेटा इस्तेमाल करें।",
                    "ಸಾರ್ವಜನಿಕ ವೈ-ಫೈ ಅಪರಿಚಿತರೊಂದಿಗೆ ಹಂಚಿಕೆಯಾಗುತ್ತದೆ, ಆದ್ದರಿಂದ ಎಚ್ಚರಿಕೆ ವಹಿಸಿ.\n\nಹಂತಗಳು:\n1. ಯಾವುದೇ ತೆರೆದ ನೆಟ್‌ವರ್ಕ್ ಸೇರುವ ಬದಲು ಸಿಬ್ಬಂದಿಯಿಂದ ಸರಿಯಾದ ನೆಟ್‌ವರ್ಕ್ ಹೆಸರು ಕೇಳಿ.\n2. ಸಾರ್ವಜನಿಕ ವೈ-ಫೈನಲ್ಲಿ ಬ್ಯಾಂಕಿಂಗ್, UPI ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಬೇಡಿ. ಅವುಗಳಿಗೆ ಮೊಬೈಲ್ ಡೇಟಾ ಬಳಸಿ.\n3. ಮುಗಿದ ನಂತರ ವೆಬ್‌ಸೈಟ್‌ಗಳಿಂದ ಲಾಗ್ ಔಟ್ ಮಾಡಿ ಮತ್ತು ಹೊರಡುವ ಮೊದಲು ವೈ-ಫೈ ಆಫ್ ಮಾಡಿ.\n\nಉದಾಹರಣೆ: ಕೆಫೆಯಲ್ಲಿ ವೈ-ಫೈನಲ್ಲಿ ಸುದ್ದಿ ಓದಿ, ಆದರೆ ಬ್ಯಾಂಕ್ ಬ್ಯಾಲೆನ್ಸ್ ನೋಡಲು ಮೊಬೈಲ್ ಡೇಟಾ ಬಳಸಿ.",
                ),
                5,
            ),
        ],
    },
    {
        "slug": "banking-awareness",
        "category": "banking-awareness",
        "title": (
            "Banking Awareness",
            "बैंकिंग जागरूकता",
            "ಬ್ಯಾಂಕಿಂಗ್ ಅರಿವು",
        ),
        "description": (
            "Build safe habits for bank messages, calls and account details.",
            "बैंक संदेश, कॉल और खाता विवरण के लिए सुरक्षित आदतें अपनाएँ।",
            "ಬ್ಯಾಂಕ್ ಸಂದೇಶಗಳು, ಕರೆಗಳು ಮತ್ತು ಖಾತೆ ವಿವರಗಳಿಗೆ ಸುರಕ್ಷಿತ ಅಭ್ಯಾಸಗಳನ್ನು ಬೆಳೆಸಿ.",
        ),
        "lessons": [
            (
                "understand-your-bank-account",
                ("Understand your bank account", "अपना बैंक खाता समझें", "ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ಖಾತೆ ತಿಳಿಯಿರಿ"),
                (
                    "Know your account details and keep them private.",
                    "अपने खाते का विवरण जानें और उसे निजी रखें।",
                    "ನಿಮ್ಮ ಖಾತೆ ವಿವರಗಳನ್ನು ತಿಳಿದು ಖಾಸಗಿಯಾಗಿ ಇರಿಸಿ.",
                ),
                (
                    "Your bank account holds money and details that belong only to you.\n\nSteps:\n1. Learn which number is your account number and which is your customer ID.\n2. Use the bank app, passbook or statement to check activity.\n3. Keep your PIN, password and OTP private. A real bank employee will not ask for them.\n\nExample: If a caller knows your name and asks for your PIN, end the call and contact the bank yourself.",
                    "आपके बैंक खाते में पैसा और जानकारी है जो केवल आपकी है।\n\nकदम:\n1. जानें कि कौन-सा नंबर खाता संख्या है और कौन-सा ग्राहक आईडी।\n2. गतिविधि देखने के लिए बैंक ऐप, पासबुक या स्टेटमेंट इस्तेमाल करें।\n3. PIN, पासवर्ड और OTP निजी रखें। असली बैंक कर्मचारी इन्हें नहीं माँगता।\n\nउदाहरण: कॉल करने वाला आपका नाम जानता हो और PIN माँगे, तो कॉल काटें और बैंक से खुद संपर्क करें।",
                    "ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ಖಾತೆಯಲ್ಲಿ ಹಣ ಮತ್ತು ನಿಮಗೆ ಮಾತ್ರ ಸೇರಿದ ವಿವರಗಳಿವೆ.\n\nಹಂತಗಳು:\n1. ಯಾವ ಸಂಖ್ಯೆ ಖಾತೆ ಸಂಖ್ಯೆ ಮತ್ತು ಯಾವುದು ಗ್ರಾಹಕ ಐಡಿ ಎಂದು ತಿಳಿಯಿರಿ.\n2. ಚಟುವಟಿಕೆ ನೋಡಲು ಬ್ಯಾಂಕ್ ಆ್ಯಪ್, ಪಾಸ್‌ಬುಕ್ ಅಥವಾ ಹೇಳಿಕೆ ಬಳಸಿ.\n3. PIN, ಪಾಸ್‌ವರ್ಡ್ ಮತ್ತು OTP ಖಾಸಗಿಯಾಗಿ ಇರಿಸಿ. ನಿಜವಾದ ಬ್ಯಾಂಕ್ ಸಿಬ್ಬಂದಿ ಅವುಗಳನ್ನು ಕೇಳುವುದಿಲ್ಲ.\n\nಉದಾಹರಣೆ: ಕರೆ ಮಾಡಿದವರು ನಿಮ್ಮ ಹೆಸರು ತಿಳಿದು PIN ಕೇಳಿದರೆ ಕರೆ ಮುಗಿಸಿ, ನೀವೇ ಬ್ಯಾಂಕ್ ಸಂಪರ್ಕಿಸಿ.",
                ),
                5,
            ),
            (
                "recognise-bank-fraud-messages",
                ("Recognise bank fraud messages", "बैंक धोखाधड़ी संदेश पहचानें", "ಬ್ಯಾಂಕ್ ವಂಚನೆ ಸಂದೇಶಗಳನ್ನು ಗುರುತಿಸಿ"),
                (
                    "Spot urgent messages that ask for codes or clicks.",
                    "कोड या लिंक माँगने वाले जल्दबाज़ी वाले संदेश पहचानें।",
                    "ಕೋಡ್ ಅಥವಾ ಲಿಂಕ್ ಕೇಳುವ ತುರ್ತು ಸಂದೇಶಗಳನ್ನು ಗುರುತಿಸಿ.",
                ),
                (
                    "Fraud messages often copy a bank name and push you to act fast.\n\nSteps:\n1. Treat threats such as “account will close today” as a warning sign.\n2. Never reply with an OTP, PIN, password or card number.\n3. Do not tap a link in a message about your account. Check the bank app or the number printed on your card.\n\nExample: A message offering a refund and asking you to open a link is unsafe, even if it shows your bank's logo.",
                    "धोखाधड़ी वाले संदेश बैंक का नाम नकल करते हैं और जल्दी काम करने को कहते हैं।\n\nकदम:\n1. “आज खाता बंद हो जाएगा” जैसी धमकी को चेतावनी संकेत मानें।\n2. OTP, PIN, पासवर्ड या कार्ड नंबर का जवाब कभी न दें।\n3. खाते के बारे में आए संदेश का लिंक न खोलें। बैंक ऐप या कार्ड पर छपे नंबर से जाँचें।\n\nउदाहरण: रिफंड का लालच देकर लिंक खोलने को कहने वाला संदेश असुरक्षित है, भले उस पर बैंक का लोगो हो।",
                    "ವಂಚನೆ ಸಂದೇಶಗಳು ಬ್ಯಾಂಕ್ ಹೆಸರನ್ನು ನಕಲಿಸಿ ತಕ್ಷಣ ಕ್ರಮಕ್ಕೆ ಒತ್ತಾಯಿಸುತ್ತವೆ.\n\nಹಂತಗಳು:\n1. “ಇಂದೇ ಖಾತೆ ಮುಚ್ಚುತ್ತದೆ” ಎಂಬಂತಹ ಬೆದರಿಕೆಗಳನ್ನು ಎಚ್ಚರಿಕೆ ಸೂಚನೆ ಎಂದು ಪರಿಗಣಿಸಿ.\n2. OTP, PIN, ಪಾಸ್‌ವರ್ಡ್ ಅಥವಾ ಕಾರ್ಡ್ ಸಂಖ್ಯೆಗೆ ಉತ್ತರಿಸಬೇಡಿ.\n3. ಖಾತೆ ಬಗ್ಗೆ ಬಂದ ಸಂದೇಶದ ಲಿಂಕ್ ಒತ್ತಬೇಡಿ. ಬ್ಯಾಂಕ್ ಆ್ಯಪ್ ಅಥವಾ ಕಾರ್ಡ್‌ನಲ್ಲಿ ಮುದ್ರಿತ ಸಂಖ್ಯೆಯಿಂದ ಪರಿಶೀಲಿಸಿ.\n\nಉದಾಹರಣೆ: ಮರುಪಾವತಿ ಆಮಿಷ ತೋರಿಸಿ ಲಿಂಕ್ ತೆರೆಯಲು ಹೇಳುವ ಸಂದೇಶ, ಬ್ಯಾಂಕ್ ಲೋಗೋ ಇದ್ದರೂ ಅಸುರಕ್ಷಿತ.",
                ),
                5,
            ),
            (
                "check-a-bank-message-safely",
                ("Check a bank message safely", "बैंक संदेश सुरक्षित ढंग से जाँचें", "ಬ್ಯಾಂಕ್ ಸಂದೇಶವನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಪರಿಶೀಲಿಸಿ"),
                (
                    "Verify a message without using its link.",
                    "संदेश के लिंक का उपयोग किए बिना पुष्टि करें।",
                    "ಸಂದೇಶದ ಲಿಂಕ್ ಬಳಸದೆ ಪರಿಶೀಲಿಸಿ.",
                ),
                (
                    "You can check a bank message without trusting its link.\n\nSteps:\n1. Keep the message closed and open the bank's official app instead.\n2. Or call the number printed on your card, passbook or the bank's official website.\n3. Ask the branch or customer care to confirm whether the message is real before you act.\n\nExample: Before paying a “pending charge”, open the bank app and check the transaction list yourself.",
                    "आप संदेश के लिंक पर भरोसा किए बिना उसे जाँच सकते हैं।\n\nकदम:\n1. संदेश बंद रखें और बैंक का आधिकारिक ऐप खोलें।\n2. या कार्ड, पासबुक या बैंक की आधिकारिक वेबसाइट पर छपे नंबर पर कॉल करें।\n3. कुछ करने से पहले शाखा या ग्राहक सेवा से पूछें कि संदेश असली है या नहीं।\n\nउदाहरण: “बकाया शुल्क” चुकाने से पहले बैंक ऐप खोलकर लेन-देन की सूची खुद देखें।",
                    "ಸಂದೇಶದ ಲಿಂಕ್ ನಂಬದೆಯೇ ಅದನ್ನು ಪರಿಶೀಲಿಸಬಹುದು.\n\nಹಂತಗಳು:\n1. ಸಂದೇಶ ಮುಚ್ಚಿಟ್ಟು ಬ್ಯಾಂಕ್‌ನ ಅಧಿಕೃತ ಆ್ಯಪ್ ತೆರೆಯಿರಿ.\n2. ಅಥವಾ ಕಾರ್ಡ್, ಪಾಸ್‌ಬುಕ್ ಅಥವಾ ಬ್ಯಾಂಕ್‌ನ ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್‌ನಲ್ಲಿ ಮುದ್ರಿತ ಸಂಖ್ಯೆಗೆ ಕರೆ ಮಾಡಿ.\n3. ಕ್ರಮ ತೆಗೆದುಕೊಳ್ಳುವ ಮೊದಲು ಸಂದೇಶ ನಿಜವೇ ಎಂದು ಶಾಖೆ ಅಥವಾ ಗ್ರಾಹಕ ಸೇವೆಯಿಂದ ಖಚಿತಪಡಿಸಿ.\n\nಉದಾಹರಣೆ: “ಬಾಕಿ ಶುಲ್ಕ” ಪಾವತಿಸುವ ಮೊದಲು ಬ್ಯಾಂಕ್ ಆ್ಯಪ್ ತೆರೆದು ವಹಿವಾಟು ಪಟ್ಟಿ ನೀವೇ ನೋಡಿ.",
                ),
                5,
            ),
            (
                "get-help-after-bank-fraud",
                ("Get help after bank fraud", "बैंक धोखाधड़ी के बाद मदद लें", "ಬ್ಯಾಂಕ್ ವಂಚನೆಯ ನಂತರ ಸಹಾಯ ಪಡೆಯಿರಿ"),
                (
                    "Act quickly and report through official channels.",
                    "जल्दी कार्रवाई करें और आधिकारिक माध्यम से शिकायत करें।",
                    "ತಕ್ಷಣ ಕ್ರಮ ತೆಗೆದುಕೊಂಡು ಅಧಿಕೃತ ಮಾರ್ಗದಲ್ಲಿ ದೂರು ನೀಡಿ.",
                ),
                (
                    "Fast, official reporting gives the best chance of limiting loss.\n\nSteps:\n1. Call your bank immediately using the number on your card or official website. Ask them to block the card or payment.\n2. Report the fraud to the national cyber-crime helpline 1930 or the official cybercrime.gov.in website.\n3. Keep screenshots, messages and transaction details. Do not pay anyone who promises to recover the money.\n\nExample: If money leaves your account after a call, contact the bank first, then file a cyber-crime report.",
                    "तेज़ और आधिकारिक शिकायत से नुकसान कम करने का सबसे अच्छा मौका मिलता है।\n\nकदम:\n1. कार्ड या आधिकारिक वेबसाइट पर दिए नंबर से तुरंत बैंक को कॉल करें। कार्ड या भुगतान रोकने को कहें।\n2. राष्ट्रीय साइबर अपराध हेल्पलाइन 1930 या आधिकारिक cybercrime.gov.in पर शिकायत दर्ज करें।\n3. स्क्रीनशॉट, संदेश और लेन-देन विवरण सुरक्षित रखें। पैसा वापस दिलाने का वादा करने वाले को पैसे न दें।\n\nउदाहरण: कॉल के बाद खाते से पैसा कटे तो पहले बैंक से संपर्क करें, फिर साइबर अपराध रिपोर्ट दर्ज करें।",
                    "ತ್ವರಿತ ಅಧಿಕೃತ ದೂರು ನಷ್ಟವನ್ನು ಕಡಿಮೆ ಮಾಡಲು ಉತ್ತಮ ಅವಕಾಶ ನೀಡುತ್ತದೆ.\n\nಹಂತಗಳು:\n1. ಕಾರ್ಡ್ ಅಥವಾ ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್‌ನ ಸಂಖ್ಯೆಗೆ ತಕ್ಷಣ ಬ್ಯಾಂಕ್‌ಗೆ ಕರೆ ಮಾಡಿ. ಕಾರ್ಡ್ ಅಥವಾ ಪಾವತಿ ನಿಲ್ಲಿಸಲು ಹೇಳಿ.\n2. ರಾಷ್ಟ್ರೀಯ ಸೈಬರ್ ಅಪರಾಧ ಸಹಾಯವಾಣಿ 1930 ಅಥವಾ ಅಧಿಕೃತ cybercrime.gov.in ತಾಣದಲ್ಲಿ ದೂರು ನೀಡಿ.\n3. ಸ್ಕ್ರೀನ್‌ಶಾಟ್, ಸಂದೇಶಗಳು ಮತ್ತು ವಹಿವಾಟು ವಿವರಗಳನ್ನು ಉಳಿಸಿ. ಹಣ ಮರುಪಡೆಯುವ ಭರವಸೆ ನೀಡುವವರಿಗೆ ಹಣ ಕೊಡಬೇಡಿ.\n\nಉದಾಹರಣೆ: ಕರೆಯ ನಂತರ ಖಾತೆಯಿಂದ ಹಣ ಹೋದರೆ ಮೊದಲು ಬ್ಯಾಂಕ್ ಸಂಪರ್ಕಿಸಿ, ನಂತರ ಸೈಬರ್ ಅಪರಾಧ ದೂರು ದಾಖಲಿಸಿ.",
                ),
                6,
            ),
        ],
    },
    {
        "slug": "video-calling-social-media",
        "category": "video-calling-social-media",
        "title": (
            "Video Calling and Social Media",
            "वीडियो कॉल और सोशल मीडिया",
            "ವೀಡಿಯೊ ಕರೆ ಮತ್ತು ಸಾಮಾಜಿಕ ಮಾಧ್ಯಮ",
        ),
        "description": (
            "Join calls with people you know and share posts thoughtfully.",
            "परिचित लोगों के साथ कॉल में जुड़ें और सोच-समझकर पोस्ट साझा करें।",
            "ನಿಮಗೆ ತಿಳಿದ ಜನರೊಂದಿಗೆ ಕರೆಗಳಿಗೆ ಸೇರಿ ಮತ್ತು ಯೋಚಿಸಿ ಪೋಸ್ಟ್ ಹಂಚಿಕೊಳ್ಳಿ.",
        ),
        "lessons": [
            (
                "join-a-video-call",
                ("Join a video call", "वीडियो कॉल में जुड़ें", "ವೀಡಿಯೊ ಕರೆಗೆ ಸೇರಿ"),
                (
                    "Prepare your camera, microphone and link before joining.",
                    "जुड़ने से पहले कैमरा, माइक और लिंक तैयार करें।",
                    "ಸೇರುವ ಮೊದಲು ಕ್ಯಾಮೆರಾ, ಮೈಕ್ ಮತ್ತು ಲಿಂಕ್ ಸಿದ್ಧಪಡಿಸಿ.",
                ),
                (
                    "A video call lets you see and hear the other person.\n\nSteps:\n1. Open the invitation link only if you expected it from someone you know.\n2. Allow camera and microphone access when the app asks.\n3. Check your name, mute yourself until you speak, and leave the call when it ends.\n\nExample: A family member sends a video call link. Join, allow the camera, and keep the microphone muted until you are ready to talk.",
                    "वीडियो कॉल में आप दूसरे व्यक्ति को देख और सुन सकते हैं।\n\nकदम:\n1. निमंत्रण लिंक तभी खोलें जब आप उसे किसी परिचित से आने की उम्मीद कर रहे हों।\n2. ऐप पूछे तो कैमरा और माइक की अनुमति दें।\n3. अपना नाम जाँचें, बोलने तक माइक बंद रखें और कॉल खत्म होने पर बाहर निकलें।\n\nउदाहरण: परिवार का सदस्य वीडियो कॉल लिंक भेजे। जुड़ें, कैमरा चालू करें और बात करने तक माइक बंद रखें।",
                    "ವೀಡಿಯೊ ಕರೆಯಲ್ಲಿ ಇನ್ನೊಬ್ಬರನ್ನು ನೋಡಿ ಕೇಳಬಹುದು.\n\nಹಂತಗಳು:\n1. ನಿಮಗೆ ತಿಳಿದವರಿಂದ ಬರುತ್ತದೆ ಎಂದು ನಿರೀಕ್ಷಿಸಿದ್ದರೆ ಮಾತ್ರ ಆಮಂತ್ರಣ ಲಿಂಕ್ ತೆರೆಯಿರಿ.\n2. ಆ್ಯಪ್ ಕೇಳಿದಾಗ ಕ್ಯಾಮೆರಾ ಮತ್ತು ಮೈಕ್ ಅನುಮತಿ ನೀಡಿ.\n3. ನಿಮ್ಮ ಹೆಸರು ಪರಿಶೀಲಿಸಿ, ಮಾತನಾಡುವವರೆಗೆ ಮೈಕ್ ಮ್ಯೂಟ್ ಮಾಡಿ, ಕರೆ ಮುಗಿದ ಮೇಲೆ ಹೊರಬನ್ನಿ.\n\nಉದಾಹರಣೆ: ಕುಟುಂಬ ಸದಸ್ಯರು ವೀಡಿಯೊ ಕರೆ ಲಿಂಕ್ ಕಳುಹಿಸಿದ್ದಾರೆ. ಸೇರಿ, ಕ್ಯಾಮೆರಾ ಅನುಮತಿಸಿ, ಮಾತನಾಡುವವರೆಗೆ ಮೈಕ್ ಮ್ಯೂಟ್ ಇರಿಸಿ.",
                ),
                5,
            ),
            (
                "make-a-video-call",
                ("Make a video call", "वीडियो कॉल करें", "ವೀಡಿಯೊ ಕರೆ ಮಾಡಿ"),
                (
                    "Call the right contact and check before connecting.",
                    "सही संपर्क को कॉल करें और जुड़ने से पहले जाँचें।",
                    "ಸರಿಯಾದ ಸಂಪರ್ಕಕ್ಕೆ ಕರೆ ಮಾಡಿ ಮತ್ತು ಸಂಪರ್ಕಕ್ಕೆ ಮೊದಲು ಪರಿಶೀಲಿಸಿ.",
                ),
                (
                    "You can start a video call from a chat app or the phone app.\n\nSteps:\n1. Open the app and find the person's saved contact.\n2. Check the name and number, then choose the video call button.\n3. Hold the phone steady, check your camera is not covered, and end the call when finished.\n\nExample: In WhatsApp, open a chat, check the name at the top and tap the video camera icon.",
                    "आप चैट ऐप या फ़ोन ऐप से वीडियो कॉल शुरू कर सकते हैं।\n\nकदम:\n1. ऐप खोलें और व्यक्ति का सहेजा संपर्क ढूँढें।\n2. नाम और नंबर जाँचें, फिर वीडियो कॉल बटन चुनें।\n3. फ़ोन स्थिर रखें, देखें कि कैमरा ढका न हो, और काम खत्म होने पर कॉल समाप्त करें।\n\nउदाहरण: WhatsApp में चैट खोलें, ऊपर नाम जाँचें और वीडियो कैमरा आइकन दबाएँ।",
                    "ಚಾಟ್ ಆ್ಯಪ್ ಅಥವಾ ಫೋನ್ ಆ್ಯಪ್‌ನಿಂದ ವೀಡಿಯೊ ಕರೆ ಪ್ರಾರಂಭಿಸಬಹುದು.\n\nಹಂತಗಳು:\n1. ಆ್ಯಪ್ ತೆರೆದು ವ್ಯಕ್ತಿಯ ಉಳಿಸಿದ ಸಂಪರ್ಕ ಹುಡುಕಿ.\n2. ಹೆಸರು ಮತ್ತು ಸಂಖ್ಯೆ ಪರಿಶೀಲಿಸಿ, ನಂತರ ವೀಡಿಯೊ ಕರೆ ಬಟನ್ ಆಯ್ಕೆಮಾಡಿ.\n3. ಫೋನ್ ಸ್ಥಿರವಾಗಿ ಹಿಡಿಯಿರಿ, ಕ್ಯಾಮೆರಾ ಮುಚ್ಚಿಲ್ಲ ಎಂದು ನೋಡಿ, ಮುಗಿದ ಮೇಲೆ ಕರೆ ಕೊನೆಗೊಳಿಸಿ.\n\nಉದಾಹರಣೆ: WhatsApp ನಲ್ಲಿ ಚಾಟ್ ತೆರೆಯಿರಿ, ಮೇಲಿನ ಹೆಸರು ನೋಡಿ ವೀಡಿಯೊ ಕ್ಯಾಮೆರಾ ಐಕಾನ್ ಒತ್ತಿ.",
                ),
                4,
            ),
            (
                "share-photos-safely",
                ("Share photos safely", "फ़ोटो सुरक्षित रूप से साझा करें", "ಫೋಟೋಗಳನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಹಂಚಿಕೊಳ್ಳಿ"),
                (
                    "Check who will see a photo before sending it.",
                    "भेजने से पहले जाँचें कि फ़ोटो कौन देखेगा।",
                    "ಕಳುಹಿಸುವ ಮೊದಲು ಫೋಟೋ ಯಾರು ನೋಡುತ್ತಾರೆ ಎಂದು ಪರಿಶೀಲಿಸಿ.",
                ),
                (
                    "A photo can be saved or forwarded by anyone who receives it.\n\nSteps:\n1. Open the photo and look at it closely before sharing. Avoid identity cards, bank papers and anything with your address.\n2. Check whether you are sending to one person or a group, and read the group name.\n3. Ask permission before sharing a photo of someone else.\n\nExample: A family group is fine for a festival photo. Do not send a photo of your passbook or OTP to any group.",
                    "जो भी फ़ोटो पाता है, वह उसे सहेज या आगे भेज सकता है।\n\nकदम:\n1. साझा करने से पहले फ़ोटो ध्यान से देखें। पहचान पत्र, बैंक कागज़ और पते वाली चीज़ें न भेजें।\n2. जाँचें कि आप एक व्यक्ति को भेज रहे हैं या समूह को, और समूह का नाम पढ़ें।\n3. किसी और की फ़ोटो साझा करने से पहले अनुमति लें।\n\nउदाहरण: त्योहार की फ़ोटो परिवार समूह में भेजना ठीक है। पासबुक या OTP की फ़ोटो किसी समूह में न भेजें।",
                    "ಫೋಟೋ ಸ್ವೀಕರಿಸಿದ ಯಾರಾದರೂ ಅದನ್ನು ಉಳಿಸಬಹುದು ಅಥವಾ ಮುಂದೆ ಕಳುಹಿಸಬಹುದು.\n\nಹಂತಗಳು:\n1. ಹಂಚಿಕೊಳ್ಳುವ ಮೊದಲು ಫೋಟೋವನ್ನು ಎಚ್ಚರಿಕೆಯಿಂದ ನೋಡಿ. ಗುರುತಿನ ಚೀಟಿ, ಬ್ಯಾಂಕ್ ದಾಖಲೆ ಮತ್ತು ವಿಳಾಸ ಇರುವ ಚಿತ್ರಗಳನ್ನು ಕಳುಹಿಸಬೇಡಿ.\n2. ಒಬ್ಬರಿಗೆ ಅಥವಾ ಗುಂಪಿಗೆ ಕಳುಹಿಸುತ್ತಿದ್ದೀರಿ ಎಂದು ಪರಿಶೀಲಿಸಿ, ಗುಂಪಿನ ಹೆಸರು ಓದಿ.\n3. ಬೇರೆಯವರ ಫೋಟೋ ಹಂಚಿಕೊಳ್ಳುವ ಮೊದಲು ಅನುಮತಿ ಕೇಳಿ.\n\nಉದಾಹರಣೆ: ಹಬ್ಬದ ಫೋಟೋ ಕುಟುಂಬ ಗುಂಪಿಗೆ ಸರಿ. ಪಾಸ್‌ಬುಕ್ ಅಥವಾ OTP ಫೋಟೋ ಯಾವುದೇ ಗುಂಪಿಗೆ ಕಳುಹಿಸಬೇಡಿ.",
                ),
                4,
            ),
            (
                "review-social-media-privacy",
                ("Review social media privacy", "सोशल मीडिया गोपनीयता जाँचें", "ಸಾಮಾಜಿಕ ಮಾಧ್ಯಮ ಗೌಪ್ಯತೆ ಪರಿಶೀಲಿಸಿ"),
                (
                    "Limit who can see your posts and profile.",
                    "सीमित करें कि आपकी पोस्ट और प्रोफ़ाइल कौन देख सकता है।",
                    "ನಿಮ್ಮ ಪೋಸ್ಟ್ ಮತ್ತು ಪ್ರೊಫೈಲ್ ಯಾರು ನೋಡಬಹುದು ಎಂದು ಮಿತಿಗೊಳಿಸಿ.",
                ),
                (
                    "Privacy settings decide who sees what you share.\n\nSteps:\n1. Open Settings and then Privacy on the social media app.\n2. Choose Friends or Contacts instead of Everyone where possible.\n3. Review posts you are tagged in, and avoid sharing your address or travel plans publicly.\n\nExample: Set your posts to Friends, then check that a new post is not visible to the public. Report and block strangers who ask for money.",
                    "गोपनीयता सेटिंग तय करती है कि आपकी साझा की गई चीज़ें कौन देखता है।\n\nकदम:\n1. सोशल मीडिया ऐप में Settings और फिर Privacy खोलें।\n2. जहाँ संभव हो Everyone के बजाय Friends या Contacts चुनें।\n3. जिन पोस्ट में आपको टैग किया गया है उन्हें देखें, और अपना पता या यात्रा की योजना सार्वजनिक न करें।\n\nउदाहरण: पोस्ट Friends पर सेट करें, फिर देखें कि नई पोस्ट जनता को नहीं दिख रही। पैसे माँगने वाले अजनबियों को रिपोर्ट और ब्लॉक करें।",
                    "ಗೌಪ್ಯತೆ ಸೆಟ್ಟಿಂಗ್‌ಗಳು ನೀವು ಹಂಚಿಕೊಳ್ಳುವುದನ್ನು ಯಾರು ನೋಡುತ್ತಾರೆ ಎಂದು ನಿರ್ಧರಿಸುತ್ತವೆ.\n\nಹಂತಗಳು:\n1. ಸಾಮಾಜಿಕ ಮಾಧ್ಯಮ ಆ್ಯಪ್‌ನಲ್ಲಿ Settings ನಂತರ Privacy ತೆರೆಯಿರಿ.\n2. ಸಾಧ್ಯವಾದಲ್ಲಿ Everyone ಬದಲು Friends ಅಥವಾ Contacts ಆಯ್ಕೆಮಾಡಿ.\n3. ನಿಮ್ಮನ್ನು ಟ್ಯಾಗ್ ಮಾಡಿದ ಪೋಸ್ಟ್‌ಗಳನ್ನು ಪರಿಶೀಲಿಸಿ, ನಿಮ್ಮ ವಿಳಾಸ ಅಥವಾ ಪ್ರಯಾಣ ಯೋಜನೆ ಸಾರ್ವಜನಿಕವಾಗಿ ಹಂಚಬೇಡಿ.\n\nಉದಾಹರಣೆ: ಪೋಸ್ಟ್‌ಗಳನ್ನು Friends ಗೆ ಸೆಟ್ ಮಾಡಿ, ಹೊಸ ಪೋಸ್ಟ್ ಸಾರ್ವಜನಿಕರಿಗೆ ಕಾಣುತ್ತಿಲ್ಲ ಎಂದು ನೋಡಿ. ಹಣ ಕೇಳುವ ಅಪರಿಚಿತರನ್ನು ವರದಿ ಮಾಡಿ ಬ್ಲಾಕ್ ಮಾಡಿ.",
                ),
                5,
            ),
        ],
    },
]


def _stable_id(kind: str, slug: str, locale: str | None = None) -> UUID:
    suffix = f":{locale}" if locale else ""
    return uuid5(NAMESPACE_URL, f"elderly-companion:{kind}:{slug}{suffix}")


def _table(name: str, columns: tuple[tuple[str, sa.types.TypeEngine], ...]) -> sa.TableClause:
    return sa.table(name, *(sa.column(column, column_type) for column, column_type in columns))


def upgrade() -> None:
    # Category ids are deterministic (see 0010), so they can be derived without
    # querying the database. That keeps offline PostgreSQL DDL generation working.
    category_ids = {
        slug: _stable_id("category", slug)
        for slug in {course["category"] for course in COURSES}
    }

    course_table = _table(
        "courses",
        (("id", sa.Uuid()), ("category_id", sa.Uuid()), ("slug", sa.String()),
         ("title", sa.String()), ("description", sa.Text()), ("level", sa.String()),
         ("is_published", sa.Boolean()), ("sort_order", sa.Integer())),
    )
    lesson_table = _table(
        "lessons",
        (("id", sa.Uuid()), ("course_id", sa.Uuid()), ("slug", sa.String()),
         ("title", sa.String()), ("summary", sa.Text()), ("content", sa.Text()),
         ("estimated_minutes", sa.Integer()), ("sort_order", sa.Integer()),
         ("is_published", sa.Boolean())),
    )
    course_translation_table = _table(
        "course_translations",
        (("id", sa.Uuid()), ("course_id", sa.Uuid()), ("locale", sa.String()),
         ("title", sa.String()), ("description", sa.Text())),
    )
    lesson_translation_table = _table(
        "lesson_translations",
        (("id", sa.Uuid()), ("lesson_id", sa.Uuid()), ("locale", sa.String()),
         ("title", sa.String()), ("summary", sa.Text()), ("content", sa.Text())),
    )

    course_rows: list[dict[str, object]] = []
    lesson_rows: list[dict[str, object]] = []
    course_translations: list[dict[str, object]] = []
    lesson_translations: list[dict[str, object]] = []
    for course in COURSES:
        course_id = _stable_id("course", course["slug"])
        course_rows.append(
            {
                "id": course_id,
                "category_id": category_ids[course["category"]],
                "slug": course["slug"],
                "title": course["title"][0],
                "description": course["description"][0],
                "level": "beginner",
                "is_published": True,
                "sort_order": 1,
            }
        )
        for index, locale in enumerate(LOCALES):
            course_translations.append(
                {
                    "id": _stable_id("course-translation", course["slug"], locale),
                    "course_id": course_id,
                    "locale": locale,
                    "title": course["title"][index],
                    "description": course["description"][index],
                }
            )
        for order, lesson in enumerate(course["lessons"], start=1):
            lesson_slug, titles, summaries, contents, minutes = lesson
            lesson_key = f"{course['slug']}:{lesson_slug}"
            lesson_id = _stable_id("lesson", lesson_key)
            lesson_rows.append(
                {
                    "id": lesson_id,
                    "course_id": course_id,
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
                        "id": _stable_id("lesson-translation", lesson_key, locale),
                        "lesson_id": lesson_id,
                        "locale": locale,
                        "title": titles[index],
                        "summary": summaries[index],
                        "content": contents[index],
                    }
                )

    op.bulk_insert(course_table, course_rows)
    op.bulk_insert(lesson_table, lesson_rows)
    op.bulk_insert(course_translation_table, course_translations)
    op.bulk_insert(lesson_translation_table, lesson_translations)


def downgrade() -> None:
    lesson_keys = [
        f"{course['slug']}:{lesson[0]}"
        for course in COURSES
        for lesson in course["lessons"]
    ]
    lesson_ids = [_stable_id("lesson", key) for key in lesson_keys]
    course_ids = [_stable_id("course", course["slug"]) for course in COURSES]

    lesson_translation_table = _table(
        "lesson_translations",
        (("id", sa.Uuid()), ("lesson_id", sa.Uuid())),
    )
    lesson_table = _table(
        "lessons",
        (("id", sa.Uuid()), ("course_id", sa.Uuid())),
    )
    course_translation_table = _table(
        "course_translations",
        (("id", sa.Uuid()), ("course_id", sa.Uuid())),
    )
    course_table = _table("courses", (("id", sa.Uuid()),))

    op.execute(
        lesson_translation_table.delete().where(
            lesson_translation_table.c.lesson_id.in_(lesson_ids)
        )
    )
    op.execute(
        lesson_table.delete().where(lesson_table.c.id.in_(lesson_ids))
    )
    op.execute(
        course_translation_table.delete().where(
            course_translation_table.c.course_id.in_(course_ids)
        )
    )
    op.execute(course_table.delete().where(course_table.c.id.in_(course_ids)))
