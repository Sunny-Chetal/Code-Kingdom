import './ResourceBalance.css'

// Reference: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-live
//Display the student's saved resource balances
export default function ResourceBalance({resources}) {
    return (
        <aside className="resource-balance" aria-label="Your resource balances">
            <dl aria-live="polite" aria-atomic="true">
                <div>
                    <dt><span className="resource-marker resource-gold" aria-hidden="true" />Gold</dt>
                    <dd>{resources.gold.toLocaleString()}</dd>
                </div>
                <div>
                    <dt><span className="resource-marker resource-gems" aria-hidden="true" />Gems</dt>
                    <dd>{resources.gems.toLocaleString()}</dd>
                </div>
                <div>
                    <dt><span className="resource-marker resource-wood" aria-hidden="true" />Wood</dt>
                    <dd>{resources.wood.toLocaleString()}</dd>
                </div>
            </dl>
        </aside>
    );
}
