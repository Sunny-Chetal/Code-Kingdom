import {useState} from 'react'
import NPCRoleDialogue from './NPCRoleDialogue'
import LearningExperience from '../learning/LearningExperience'
import ChallengeExperience from '../learning/ChallengeExperience'

// Coordinates NPC dialogue and learning without adding state to the dashboard.
export default function KingdomInteractions() {
	const [isLearningOpen, setIsLearningOpen] = useState(false)
	const [isChallengesOpen, setIsChallengesOpen] = useState(false)

	return (
		<>
			<NPCRoleDialogue
				onOpenTutorial={() => setIsLearningOpen(true)}
				onOpenChallenges={() => setIsChallengesOpen(true)}
			/>

			<LearningExperience
				isOpen={isLearningOpen}
				onClose={() => setIsLearningOpen(false)}
			/>

			{isChallengesOpen && (
				<ChallengeExperience
					isOpen={isChallengesOpen}
					onClose={() => setIsChallengesOpen(false)}
				/>
			)}
		</>
	)
}