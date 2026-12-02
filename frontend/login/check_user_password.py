from getpass import getpass

import db


def main() -> int:
    username = input("Username: ").strip()
    password = getpass("Candidate password (input hidden): ")

    user = db.get_user_by_username(username)
    if user is None:
        print("No account found for that username.")
        return 1

    if db.verify_password(user, password):
        print("Password matches the stored hash.")
        return 0

    print("Password does not match.")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
