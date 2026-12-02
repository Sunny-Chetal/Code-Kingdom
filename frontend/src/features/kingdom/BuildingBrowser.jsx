import {useEffect, useState} from 'react'
import LearningWindow from '../learning/LearningWindow'
import {sendKingdomCommand} from './kingdomBridge'
import {purchaseBuilding} from '../../services/api'
import buildingCatalogue from './buildingCatalogue'
import './BuildingBrowser.css'

//Show the building browser window
export default function BuildingBrowser({isOpen, onClose, ownedBuildings = [], onKingdomChange}) {
    const [selectedBuildingId, setSelectedBuildingId] = useState('library');
    //Message shown after a purchase succeeds or fails
    const [purchaseMessage, setPurchaseMessage] = useState('');
    //True when the message is about a refused purchase, so it can be styled as a warning
    const [isPurchaseRefused, setIsPurchaseRefused] = useState(false);
    //The version being bought, so its button can't be clicked twice
    const [buyingVersionId, setBuyingVersionId] = useState(null);

    //Get the selected building and its versions
    const selectedBuilding = buildingCatalogue.find(building => building.id === selectedBuildingId);

    // Reference: https://react.dev/reference/react/useEffect
    useEffect(() => {
        if (!isOpen) {
            return;
        }

        //Pause movement while browsing buildings
        sendKingdomCommand({type: 'set-controls', enabled: false});

        return () => {
            //Restore movement when the window closes
            sendKingdomCommand({type: 'set-controls', enabled: true});
        };
    }, [isOpen]);

    function getVersionLabel(version) {
        if (version.level === 1) {
            return 'Level I';
        }

        if (version.branch === 'a') {
            return 'Level II · Branch A';
        }

        return 'Level II · Branch B';
    }
     //Reference: Learned how to handle the Buy button click from the React docs (https://react.dev/learn/responding-to-events)
    //Turns {gold: 50, gems: 25, wood: 100} into "50 gold, 25 gems, 100 wood", or "free"
    function describePrice(price) {
        const parts = ['gold', 'gems', 'wood']
            .filter(resource => price[resource] > 0)
            .map(resource => `${price[resource]} ${resource}`);
        return parts.length > 0 ? parts.join(', ') : 'free';
    }

    //Turns {gold: 10, wood: 50} into "You need 10 more gold and 50 more wood"
    function describeMissing(missing) {
        const parts = ['gold', 'gems', 'wood']
            .filter(resource => missing[resource] > 0)
            .map(resource => `${missing[resource]} more ${resource}`);
        return 'You need ' + parts.join(' and ');
    }

    async function buyVersion(version) {
        setBuyingVersionId(version.id);
        setPurchaseMessage('');
        setIsPurchaseRefused(false);
        try {
            //The server checks the price, so the student can't buy something they can't afford
            const updatedKingdom = await purchaseBuilding(version.id);
            //Updates the balances shown at the top of the screen too
            onKingdomChange?.(updatedKingdom);
            setPurchaseMessage(`You bought ${version.label} for ${describePrice(version.price)}!`);
        } catch (error) {
            setIsPurchaseRefused(true);
            //409 means the student couldn't afford it; the Buy button stays so they can try again later
            if (error.status === 409 && error.missing) {
                setPurchaseMessage(`Insufficient funds for ${version.label}. ${describeMissing(error.missing)}.`);
            } else {
                setPurchaseMessage(error.message);
            }
        } finally {
            setBuyingVersionId(null);
        }
    }

    function showPrice(price) {
        if (!price || price.gold === null || price.gems === null || price.wood === null) {
            return <p className="building-price">Price not set</p>;
        }

        return (
            <dl className="building-price">
                <div><dt>Gold</dt><dd>{price.gold}</dd></div>
                <div><dt>Gems</dt><dd>{price.gems}</dd></div>
                <div><dt>Wood</dt><dd>{price.wood}</dd></div>
            </dl>
        );
    }

    return (
        <LearningWindow
            isOpen={isOpen}
            onClose={onClose}
            title="Artisan's Workshop"
        >
            <section className="learning-panel building-browser">
                <p className="building-introduction">Choose a building to explore its designs.</p>
                {purchaseMessage && (
                    <p
                        className={isPurchaseRefused ? 'building-purchase-message building-purchase-refused' : 'building-purchase-message'}
                        role={isPurchaseRefused ? 'alert' : 'status'}
                    >
                        {purchaseMessage}
                    </p>
                )}

                {/* Choose which building versions to display */}
                <div className="building-categories" role="group" aria-label="Building categories">
                    {buildingCatalogue.map(building => (
                        <button
                            key={building.id}
                            type="button"
                            aria-pressed={selectedBuildingId === building.id}
                            onClick={() => setSelectedBuildingId(building.id)}
                        >
                            {building.name}
                        </button>
                    ))}
                </div>

                <h3 className="building-category-title">{selectedBuilding.name}</h3>

                {/* Show the artwork and price for each version */}
                <div className="building-cards">
                    {selectedBuilding.versions.map(version => (
                        <article className="building-card" key={version.id}>
                            <div className="building-artwork">
                                <img src={version.artwork} alt={version.label} />
                            </div>
                            <h4>{version.label}</h4>
                            <p className="building-version">{getVersionLabel(version)}</p>
                            {showPrice(version.price)}
                            {ownedBuildings.includes(version.id) ? (
                                <p className="building-owned">Owned</p>
                            ) : (
                                <button
                                    type="button"
                                    className="building-buy"
                                    disabled={buyingVersionId !== null}
                                    onClick={() => buyVersion(version)}
                                >
                                    {buyingVersionId === version.id ? 'Buying...' : 'Buy'}
                                </button>
                            )}
                        </article>
                    ))}
                </div>
            </section>
        </LearningWindow>
    );
}
