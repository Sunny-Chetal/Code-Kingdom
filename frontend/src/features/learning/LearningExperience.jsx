import {useEffect, useState} from 'react'
import Tutorial, {TutorialReplayList} from './Tutorial' // Imports the logic for tutorials
import tutorials from './data/tutorial' // Tutorials in progression order.import Button from './components/Button'
import LearningWindow from './LearningWindow'
import {getTutorialProgress, markTutorialCompleted} from '../../services/api'

export default function LearningExperience({isOpen, onClose}) {
	// State variable to track completed tutorials
	// Reference: (https://react.dev/learn/state-a-components-memory)
	const [completedTutorialIds, setCompletedTutorialIds] = useState([])
	const [progressError, setProgressError] = useState('')
	// Tracks a previously completed lesson being reviewed.
	const [replayTutorialId, setReplayTutorialId] = useState(null)

	// Reference: (https://react.dev/reference/react/useEffect)
	useEffect(() => {
		let isMounted = true
		getTutorialProgress()
			.then(progress => {
				if (isMounted) {
					setCompletedTutorialIds(previousIds =>
						[...new Set([...previousIds, ...progress.completed_tutorial_ids])]
					)
				}
			})
			.catch(error => {
				if (isMounted) {
					setProgressError('Tutorial progress could not be loaded: ' + error.message)
				}
			})
		return () => {
			isMounted = false
		}
	}, [])

	const currentTutorial = tutorials.find(tutorial => !completedTutorialIds.includes(tutorial.id))
	const replayTutorial = tutorials.find(tutorial => tutorial.id === replayTutorialId)
	const isReplayingTutorial = replayTutorial !== undefined
	// A missing current tutorial means every tutorial has been completed.
	const allTutorialsCompleted = currentTutorial === undefined
	// Keep saved lessons replayable, including the current lesson after a reload.
	const completedTutorials = tutorials.filter(tutorial => completedTutorialIds.includes(tutorial.id))

	// Function for recording the completion
	async function completeTutorial(tutorialId) {
		// Save the completion before showing it as complete in the tutorial list.
		setProgressError('')
		try {
			const progress = await markTutorialCompleted(tutorialId)
			setCompletedTutorialIds(previousIds =>
				[...new Set([...previousIds, ...progress.completed_tutorial_ids])]
			)
		} catch (error) {
			setProgressError('Tutorial progress could not be saved: ' + error.message)
		}
	}

	// Reference: For formatting like this, I had ChatGPT help format things correctly with colors/borders that looked good as well.
	return (
		<LearningWindow
			isOpen={isOpen}
			onClose={onClose}
			title={replayTutorial?.title ?? currentTutorial?.title ?? 'Learning completed'}
		>
			{progressError && <p className="mb-3 text-red-300" role="alert">{progressError}</p>}
			{/* Keep the active lesson mounted while a completed one is being replayed. */}
			{currentTutorial && (
				<div hidden={isReplayingTutorial}>
					<Tutorial
						key={currentTutorial.id}
						tutorial={currentTutorial}
						completedTutorialIds={completedTutorialIds}
						onComplete={completeTutorial}
						completedTutorials={completedTutorials}
						onReplayTutorial={setReplayTutorialId}
					/>
				</div>
			)}

			{replayTutorial && (
				<Tutorial
					key={replayTutorial.id}
					tutorial={replayTutorial}
					completedTutorialIds={completedTutorialIds}
					isReplay
					onReturnToCurrent={() => setReplayTutorialId(null)}
				/>
			)}

			{allTutorialsCompleted && !replayTutorial && (
				<section className="learning-panel">
					<p role="status">You have completed all available tutorials.</p>
					<TutorialReplayList tutorials={completedTutorials} onReplay={setReplayTutorialId} />
				</section>
			)}
		</LearningWindow>
	)
}
