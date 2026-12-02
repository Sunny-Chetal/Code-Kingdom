// Reference: https://vite.dev/guide/assets.html
import libraryI from '../../assets/kingdom/libraryI.png';
import libraryIIa from '../../assets/kingdom/libraryIIa.png';
import libraryIIb from '../../assets/kingdom/libraryIIb.png';
import castleI from '../../assets/kingdom/castleI.png';
import castleIIa from '../../assets/kingdom/castleIIa.png';
import castleIIb from '../../assets/kingdom/castleIIb.png';
import workshopI from '../../assets/kingdom/workshopI.png';
import workshopIIa from '../../assets/kingdom/workshopIIa.png';
import workshopIIb from '../../assets/kingdom/workshopIIb.png';
import farmI from '../../assets/kingdom/farmI.png';
import farmIIa from '../../assets/kingdom/farmIIa.png';
import farmIIb from '../../assets/kingdom/farmIIb.png';
import towerI from '../../assets/kingdom/towerI.png';
import towerIIa from '../../assets/kingdom/towerIIa.png';
import towerIIb from '../../assets/kingdom/towerIIb.png';
import marketI from '../../assets/kingdom/marketI.png';
import marketIIa from '../../assets/kingdom/marketIIa.png';
import marketIIb from '../../assets/kingdom/marketIIb.png';

//Set each resource price when the building costs are decided
//Null means the price has not been set
const buildingCatalogue = [
    {
        id: 'library',
        name: 'Library',
        versions: [
            {
                id: 'libraryI',
                label: 'Library I',
                level: 1,
                artwork: libraryI,
                price: {gold: 0, gems: 0, wood: 0},
            },
            {
                id: 'libraryIIa',
                label: 'Library IIa',
                level: 2,
                branch: 'a',
                artwork: libraryIIa,
                price: {gold: 50, gems: 25, wood: 100},
            },
            {
                id: 'libraryIIb',
                label: 'Library IIb',
                level: 2,
                branch: 'b',
                artwork: libraryIIb,
                price: {gold: 100, gems: 50, wood: 200},
            },
        ],
    },
    {
        id: 'castle',
        name: 'Castle',
        versions: [
            {
                id: 'castleI',
                label: 'Castle I',
                level: 1,
                artwork: castleI,
                price: {gold: 0, gems: 0, wood: 0},
            },
            {
                id: 'castleIIa',
                label: 'Castle IIa',
                level: 2,
                branch: 'a',
                artwork: castleIIa,
                price: {gold: 50, gems: 25, wood: 100},
            },
            {
                id: 'castleIIb',
                label: 'Castle IIb',
                level: 2,
                branch: 'b',
                artwork: castleIIb,
                price: {gold: 100, gems: 50, wood: 200},
            },
        ],
    },
    {
        id: 'workshop',
        name: 'Workshop',
        versions: [
            {
                id: 'workshopI',
                label: 'Workshop I',
                level: 1,
                artwork: workshopI,
                price: {gold: 0, gems: 0, wood: 0},
            },
            {
                id: 'workshopIIa',
                label: 'Workshop IIa',
                level: 2,
                branch: 'a',
                artwork: workshopIIa,
                price: {gold: 50, gems: 25, wood: 100},
            },
            {
                id: 'workshopIIb',
                label: 'Workshop IIb',
                level: 2,
                branch: 'b',
                artwork: workshopIIb,
                price: {gold: 100, gems: 50, wood: 200},
            },
        ],
    },
    {
        id: 'farm',
        name: 'Farm',
        versions: [
            {
                id: 'farmI',
                label: 'Farm I',
                level: 1,
                artwork: farmI,
                price: {gold: 0, gems: 0, wood: 0},
            },
            {
                id: 'farmIIa',
                label: 'Farm IIa',
                level: 2,
                branch: 'a',
                artwork: farmIIa,
                price: {gold: 50, gems: 25, wood: 100},
            },
            {
                id: 'farmIIb',
                label: 'Farm IIb',
                level: 2,
                branch: 'b',
                artwork: farmIIb,
                price: {gold: 100, gems: 50, wood: 200},
            },
        ],
    },
    {
        id: 'tower',
        name: 'Tower',
        versions: [
            {
                id: 'towerI',
                label: 'Tower I',
                level: 1,
                artwork: towerI,
                price: {gold: 0, gems: 0, wood: 0},
            },
            {
                id: 'towerIIa',
                label: 'Tower IIa',
                level: 2,
                branch: 'a',
                artwork: towerIIa,
                price: {gold: 50, gems: 25, wood: 100},
            },
            {
                id: 'towerIIb',
                label: 'Tower IIb',
                level: 2,
                branch: 'b',
                artwork: towerIIb,
                price: {gold: 100, gems: 50, wood: 200},
            },
        ],
    },
    {
        id: 'market',
        name: 'Market',
        versions: [
            {
                id: 'marketI',
                label: 'Market I',
                level: 1,
                artwork: marketI,
                price: {gold: 0, gems: 0, wood: 0},
            },
            {
                id: 'marketIIa',
                label: 'Market IIa',
                level: 2,
                branch: 'a',
                artwork: marketIIa,
                price: {gold: 50, gems: 25, wood: 100},
            },
            {
                id: 'marketIIb',
                label: 'Market IIb',
                level: 2,
                branch: 'b',
                artwork: marketIIb,
                price: {gold: 100, gems: 50, wood: 200},
            },
        ],
    },
];

export default buildingCatalogue;
