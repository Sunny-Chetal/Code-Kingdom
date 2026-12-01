import uuid
import psycopg
import pytest

import db

# =========================================================
# Kingdom Purchases
# =========================================================

def make_student(gold=0, gems=0, wood=0, buildings=None):
    #Create a student with the given balances and buildings
    username = f"user_{uuid.uuid4().hex[:6]}"
    assert db.create_user(username, "SecretPassword1", f"{username}@example.com") is True
    db.save_kingdom_state(username, gold, gems, wood, buildings or [])
    return username

def test_buy_a_free_level_one_building():  # CK-40
    username = make_student()
    kingdom = db.purchase_building(username, "libraryI")
    assert kingdom["buildings"] == ["libraryI"]

def test_upgrade_when_student_has_enough_resources():  # CK-40
    username = make_student(gold=50, gems=25, wood=100, buildings=["libraryI"])
    kingdom = db.purchase_building(username, "libraryIIa")
    assert kingdom["buildings"] == ["libraryIIa"]  # The upgrade replaces Library I.

def test_cannot_upgrade_without_the_level_one_building():  # CK-40
    username = make_student(gold=500, gems=500, wood=500)
    with pytest.raises(db.PurchaseError):
        db.purchase_building(username, "castleIIb")

def test_cannot_buy_the_other_branch_after_upgrading():  # CK-40
    username = make_student(gold=500, gems=500, wood=500, buildings=["marketIIa"])
    with pytest.raises(db.PurchaseError, match="already upgraded"):
        db.purchase_building(username, "marketIIb")

def test_cannot_buy_a_building_already_owned():  # CK-40
    username = make_student(buildings=["farmI"])
    with pytest.raises(db.PurchaseError):
        db.purchase_building(username, "farmI")

def test_cannot_buy_without_enough_resources():  # CK-40
    username = make_student(gold=10, buildings=["towerI"])
    with pytest.raises(db.PurchaseError):
        db.purchase_building(username, "towerIIa")

def test_unknown_building_is_refused():  # CK-40
    username = make_student()
    with pytest.raises(db.PurchaseError):
        db.purchase_building(username, "dragonI")

def test_purchase_subtracts_the_cost():  # CK-41
    username = make_student(gold=130, gems=60, wood=250, buildings=["workshopI"])
    kingdom = db.purchase_building(username, "workshopIIb")  # Costs 100 gold, 50 gems, 200 wood.
    assert kingdom["resources"] == {"gold": 30, "gems": 10, "wood": 50}

def test_free_building_costs_nothing():  # CK-41
    username = make_student(gold=5, gems=5, wood=5)
    kingdom = db.purchase_building(username, "castleI")
    assert kingdom["resources"] == {"gold": 5, "gems": 5, "wood": 5}

def test_new_balances_are_saved():  # CK-41
    username = make_student(gold=50, gems=25, wood=100, buildings=["libraryI"])
    db.purchase_building(username, "libraryIIa")
    assert db.get_kingdom_state(username)["resources"] == {"gold": 0, "gems": 0, "wood": 0}
