import {useEffect, useState} from 'react'
import LearningWindow from '../learning/LearningWindow'
import {sendKingdomCommand} from './kingdomBridge'
import buildingCatalogue from './buildingCatalogue'
import './BuildingBrowser.css'

//Show the building browser window
export default function BuildingBrowser({isOpen, onClose}) {
    const [selectedBuildingId, setSelectedBuildingId] = useState('library');

    //Get the selected building and its versions
    const selectedBuilding = buildingCatalogue.find(building => building.id === selectedBuildingId);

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
                        </article>
                    ))}
                </div>
            </section>
        </LearningWindow>
    );
}
