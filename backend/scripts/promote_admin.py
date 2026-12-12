"""Explicit operator command to grant admin to an existing account.

Run from backend: ``python -m scripts.promote_admin user@example.com``.
No account or credential is created by this command.
"""
import sys

from sqlalchemy import select

from app.db.session import get_session_factory
from app.models.user import User


def main() -> int:
    if len(sys.argv) != 2:
        print("Usage: python -m scripts.promote_admin <existing-account-email>")
        return 2
    with get_session_factory()() as session:
        user = session.scalar(select(User).where(User.email == sys.argv[1].strip().lower()))
        if user is None:
            print("No matching account exists. Register the operator account first.")
            return 1
        user.is_admin = True
        session.commit()
        print(f"Administrator access granted to {user.email}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
