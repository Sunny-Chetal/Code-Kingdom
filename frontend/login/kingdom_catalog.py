
building_types = {
    "libraryI": "Library",
    "libraryIIa": "Library",
    "libraryIIb": "Library",
    "castleI": "Castle",
    "castleIIa": "Castle",
    "castleIIb": "Castle",
    "workshopI": "Workshop",
    "workshopIIa": "Workshop",
    "workshopIIb": "Workshop",
    "farmI": "Farm",
    "farmIIa": "Farm",
    "farmIIb": "Farm",
    "towerI": "Tower",
    "towerIIa": "Tower",
    "towerIIb": "Tower",
    "marketI": "Market",
    "marketIIa": "Market",
    "marketIIb": "Market"
}
#Reference: Prices copied from Sunny's buildingCatalogue.js;
#Price of each building version, used to check purchases on the server
#Must match the prices in frontend/src/features/kingdom/buildingCatalogue.js
building_prices = {
    "libraryI": {"gold": 0, "gems": 0, "wood": 0},
    "libraryIIa": {"gold": 50, "gems": 25, "wood": 100},
    "libraryIIb": {"gold": 100, "gems": 50, "wood": 200},
    "castleI": {"gold": 0, "gems": 0, "wood": 0},
    "castleIIa": {"gold": 50, "gems": 25, "wood": 100},
    "castleIIb": {"gold": 100, "gems": 50, "wood": 200},
    "workshopI": {"gold": 0, "gems": 0, "wood": 0},
    "workshopIIa": {"gold": 50, "gems": 25, "wood": 100},
    "workshopIIb": {"gold": 100, "gems": 50, "wood": 200},
    "farmI": {"gold": 0, "gems": 0, "wood": 0},
    "farmIIa": {"gold": 50, "gems": 25, "wood": 100},
    "farmIIb": {"gold": 100, "gems": 50, "wood": 200},
    "towerI": {"gold": 0, "gems": 0, "wood": 0},
    "towerIIa": {"gold": 50, "gems": 25, "wood": 100},
    "towerIIb": {"gold": 100, "gems": 50, "wood": 200},
    "marketI": {"gold": 0, "gems": 0, "wood": 0},
    "marketIIa": {"gold": 50, "gems": 25, "wood": 100},
    "marketIIb": {"gold": 100, "gems": 50, "wood": 200}
}

def validate_building(buildings: list[str]) -> bool:
    if not isinstance(buildings, list):
        raise ValueError("Buildings Must Be A List")

    seen_types = set()

    for building in buildings:
        if not isinstance(building, str):
            raise ValueError("Building Must Be A String")

        if building not in building_types:
            raise ValueError(f"Unknown {building} Building Type")

        if building_types[building] not in seen_types:
            seen_types.add(building_types[building])
        else:
            return False

    return True