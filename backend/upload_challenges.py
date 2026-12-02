# Seed the default minigame challenges into this installation's database.


from pydantic import ValidationError
from sqlalchemy.dialects.postgresql import insert as postgres_insert

from services.core.db import SessionLocal
from services.core.models import CodingQuestionRecord, CodingQuestionSeedRecord
from services.core.schemas import CodingQuestionCreate


# Base challenges before admins add more
CHALLENGES = [
    {
        "slug": "variables-challenge",
        "title": "Variables Challenge",
        "description": "Create a variable named gold with a value of 100, add 25 to it, then print gold.",
        "starter_code": "",
        "checks": {
            "variables": {"gold": 125},
            "printedVariables": ["gold"],
            "output": "125",
        },
        "difficulty": "easy",
        "tier": 1,
    },
    {
        "slug": "strings-challenge",
        "title": "Strings Challenge",
        "description": 'Create a variable named kingdom with the value "Code Kingdom", then print it.',
        "starter_code": "",
        "checks": {
            "variables": {"kingdom": "Code Kingdom"},
            "printedVariables": ["kingdom"],
            "output": "Code Kingdom",
        },
        "difficulty": "easy",
        "tier": 1,
    },
    {
        "slug": "subtraction-challenge",
        "title": "Kingdom Treasury",
        "description": "Your kingdom has 100 gold and spends 25 of it. Store the total in a variable named gold, then print it.",
        "starter_code": "",
        "checks": {
            "variables": {"gold": 75},
            "printedVariables": ["gold"],
            "output": "75",
        },
        "difficulty": "easy",
        "tier": 1,
    },
    {
        "slug": "joining-strings-challenge",
        "title": "Welcome to the Kingdom",
        "description": 'Store the text "Welcome to Code Kingdom" in a variable named greeting, then print it.',
        "starter_code": "",
        "checks": {
            "variables": {"greeting": "Welcome to Code Kingdom"},
            "printedVariables": ["greeting"],
            "output": "Welcome to Code Kingdom",
        },
        "difficulty": "medium",
        "tier": 2,
    },
    {
        "slug": "comparisons-challenge",
        "title": "Can You Afford a Tower?",
        "description": "You have 100 gold and a tower costs 75. Store whether your gold is greater than or equal to the cost in can_build, then print can_build.",
        "starter_code": "",
        "checks": {
            "variables": {"can_build": True},
            "printedVariables": ["can_build"],
            "output": "True",
        },
        "difficulty": "medium",
        "tier": 2,
    },
]


def prepare_challenges() -> list[CodingQuestionCreate]:
    prepared = []
    for number, challenge in enumerate(CHALLENGES, start=1):
        try:
            prepared.append(CodingQuestionCreate.model_validate(challenge))
        except ValidationError as error:
            raise SystemExit(f"Default challenge {number} is invalid:\n{error}") from error

    slugs = [challenge.slug for challenge in prepared]
    if len(slugs) != len(set(slugs)):
        raise SystemExit("CHALLENGES contains duplicate slugs.")
    return prepared


def seed_missing_challenges() -> tuple[int, int]:
    """Insert each default slug once, without overwriting admin-managed questions."""
    challenges = prepare_challenges()
    added = 0
    skipped = 0

    with SessionLocal.begin() as session:
        for challenge in challenges:
            # A seed marker keeps an intentional admin deletion from being undone
            # on the next service restart.
            if session.get(CodingQuestionSeedRecord, challenge.slug) is not None:
                skipped += 1
                continue

            result = session.execute(
                # Reference: (https://docs.sqlalchemy.org/en/20/dialects/postgresql.html#insert-on-conflict-upsert)
                # Reference: (https://www.postgresql.org/docs/current/sql-insert.html)
                postgres_insert(CodingQuestionRecord)
                .values(**challenge.model_dump())
                .on_conflict_do_nothing(index_elements=[CodingQuestionRecord.slug])
            )
            if result.rowcount and result.rowcount > 0:
                added += 1
            else:
                # Preserve an existing question with this slug, including admin edits.
                skipped += 1

            session.execute(
                postgres_insert(CodingQuestionSeedRecord)
                .values(slug=challenge.slug)
                .on_conflict_do_nothing(index_elements=[CodingQuestionSeedRecord.slug])
            )

    return added, skipped


def main() -> None:
    added, skipped = seed_missing_challenges()
    print(f"Added {added} challenge(s); skipped {skipped} previously handled slug(s).")


if __name__ == "__main__":
    main()