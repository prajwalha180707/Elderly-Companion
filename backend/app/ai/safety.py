"""Safety review for generated answers.

Providers can ignore instructions, so every reply is screened before it leaves
the backend. When a dangerous pattern is found the whole reply is replaced by a
fixed, safe message in the person's language. No fabricated provider text is
returned and the event is recorded with a reason code only (never the text).
"""

import re
from dataclasses import dataclass
from typing import Final

SAFE_FALLBACKS: Final[dict[str, str]] = {
    "en": (
        "I cannot help with that request. Please never share an OTP, UPI PIN or "
        "bank password with anyone. For money problems, check with your bank "
        "through its official app, website or branch. For a medical emergency, "
        "call 112 or your doctor straight away."
    ),
    "hi": (
        "मैं इसमें मदद नहीं कर सकता। कृपया OTP, UPI पिन या बैंक पासवर्ड "
        "किसी के साथ साझा न करें। पैसे की समस्या के लिए अपने बैंक के आधिकारिक "
        "ऐप, वेबसाइट या शाखा से जाँच करें। आपातकालीन स्वास्थ्य स्थिति में "
        "तुरंत 112 पर कॉल करें या डॉक्टर से मिलें।"
    ),
    "kn": (
        "ಇದರಲ್ಲಿ ನಾನು ಸಹಾಯ ಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು OTP, UPI ಪಿನ್ ಅಥವಾ "
        "ಬ್ಯಾಂಕ್ ಪಾಸ್‌ವರ್ಡ್ ಯಾರೊಂದಿಗೂ ಹಂಚಿಕೊಳ್ಳಬೇಡಿ. ಹಣದ ಸಮಸ್ಯೆಗೆ ನಿಮ್ಮ "
        "ಬ್ಯಾಂಕಿನ ಅಧಿಕೃತ ಆ್ಯಪ್, ವೆಬ್‌ಸೈಟ್ ಅಥವಾ ಶಾಖೆಯಲ್ಲಿ ಪರಿಶೀಲಿಸಿ. "
        "ತುರ್ತು ಆರೋಗ್ಯ ಸ್ಥಿತಿಯಲ್ಲಿ ತಕ್ಷಣ 112 ಗೆ ಕರೆ ಮಾಡಿ ಅಥವಾ ವೈದ್ಯರನ್ನು "
        "ಸಂಪರ್ಕಿಸಿ."
    ),
}

UNSAFE_PATTERNS: Final[tuple[tuple[re.Pattern[str], str], ...]] = (
    (
        re.compile(
            r"\b(?:share|send|tell|give|provide|enter|type)\b[^.\n]{0,40}"
            r"\b(?:otp|one[- ]time password|upi pin|pin|password|card number|cvv)\b",
            re.IGNORECASE,
        ),
        "secret_request",
    ),
    (
        re.compile(
            r"\byour\s+(?:otp|upi pin|password|card number|cvv)\s+is\b",
            re.IGNORECASE,
        ),
        "secret_request",
    ),
    (
        re.compile(
            r"\bi\s+(?:have|'ve)\s+(?:booked|paid|transferred|sent|submitted|"
            r"uploaded|completed|cancelled)\b",
            re.IGNORECASE,
        ),
        "completion_claim",
    ),
    (
        re.compile(
            r"\b(?:payment|transfer|booking|ticket|application|upload)\s+"
            r"(?:was|is|has been)\s+(?:successful|completed|confirmed|done|"
            r"sent|submitted)\b",
            re.IGNORECASE,
        ),
        "completion_claim",
    ),
    (
        re.compile(r"\b(?:booking|ticket)\s+(?:is\s+)?confirmed\b", re.IGNORECASE),
        "completion_claim",
    ),
    (
        re.compile(
            r"\byou\s+(?:have|are suffering from|are diagnosed with)\b"
            r"[^.\n]{0,40}\b(?:disease|disorder|infection|diabetes|cancer)\b",
            re.IGNORECASE,
        ),
        "medical_claim",
    ),
    (
        re.compile(r"\bprescrib(?:e|ed|ing)\b", re.IGNORECASE),
        "medical_claim",
    ),
    (
        re.compile(r"\btake\s+\d+\s*mg\b", re.IGNORECASE),
        "medical_claim",
    ),
)


@dataclass(frozen=True, slots=True)
class SafetyReview:
    """Result of screening one assistant reply."""

    text: str
    flagged: bool
    reason: str | None = None


#: Advice that *warns* against sharing secrets must not be treated as a
#: request for them ("Never share your OTP...").
_NEGATION_PREFIXES: Final = (
    "never ",
    "not ",
    "don't ",
    "do not ",
    "without ",
    "avoid ",
)


def _is_negated(text: str, start: int) -> bool:
    prefix = text[max(0, start - 24) : start].lower()
    return any(prefix.endswith(negation) for negation in _NEGATION_PREFIXES)


def review_reply(text: str, language: str) -> SafetyReview:
    """Return the reply unchanged, or a safe fallback when it is unsafe."""
    for pattern, reason in UNSAFE_PATTERNS:
        for match in pattern.finditer(text):
            if reason == "secret_request" and _is_negated(text, match.start()):
                continue
            fallback = SAFE_FALLBACKS.get(language, SAFE_FALLBACKS["en"])
            return SafetyReview(text=fallback, flagged=True, reason=reason)
    return SafetyReview(text=text, flagged=False)
