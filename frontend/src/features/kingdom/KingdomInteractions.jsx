import {useState} from 'react'
import NPCRoleDialogue from './NPCRoleDialogue'
import LearningExperience from '../learning/LearningExperience'
import ChallengeExperience from '../learning/ChallengeExperience'
import BuildingBrowser from './BuildingBrowser'

//Manage the NPC dialogue, tutorials, challenges, and building browser
export default function KingdomInteractions({kingdomState, onResourcesChange, onKingdomChange}) {
	const [isLearningOpen, setIsLearningOpen] = useState(false)
	const [isChallengesOpen, setIsChallengesOpen] = useState(false)
	const [isBuildingBrowserOpen, setIsBuildingBrowserOpen] = useState(false)

	return (
		<>
			<NPCRoleDialogue
				onOpenTutorial={() => setIsLearningOpen(true)}
				onOpenChallenges={() => setIsChallengesOpen(true)}
				onOpenBuildingShop={() => setIsBuildingBrowserOpen(true)}
			/>

			<LearningExperience
				isOpen={isLearningOpen}
				onClose={() => setIsLearningOpen(false)}
			/>

			{isChallengesOpen && (
				<ChallengeExperience
					isOpen={isChallengesOpen}
					onClose={() => setIsChallengesOpen(false)}
					onResourcesChange={onResourcesChange}
				/>
			)}
			<BuildingBrowser
				isOpen={isBuildingBrowserOpen}
				onClose={() => setIsBuildingBrowserOpen(false)}
				ownedBuildings={kingdomState?.buildings ?? []}
				onKingdomChange={onKingdomChange}
			/>
		</>
	)
}
