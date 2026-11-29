import {useEffect, useState} from 'react'
import Button from '../../components/ui/Button'
import CodingMinigame from './CodingMinigame'
import LearningWindow from './LearningWindow'
import LevelChallenges from './LevelChallenges'
import {
	getMinigameProgress, getProgressionQuestions,
	markMinigameCompleted, submitChallengeAnswer,
} from '../../services/api'

// Shows database challenges and replay options in the Knight's separate window.
export default function ChallengeExperience({isOpen, onClose}) {
	const [completedChallengeIds, setCompletedChallengeIds] = useState([])
	const [progression, setProgression] = useState(null)
	const [activeChallenge, setActiveChallenge] = useState(null)
	const [challengeDrafts, setChallengeDrafts] = useState({})
	const [progressError, setProgressError] = useState('')
	const [isLoading, setIsLoading] = useState(true)

	useEffect(() => {
		if (!isOpen) {
			return
		}

		let isMounted = true

		Promise.all([getMinigameProgress(), getProgressionQuestions()])
			.then(([savedProgress, loadedProgression]) => {
				if (isMounted) {
					setCompletedChallengeIds(savedProgress.completed_minigame_ids)
					setProgression(loadedProgression)
					setProgressError('')
				}
			})
			.catch(error => {
				if (isMounted) {
					setProgressError('Challenges could not be loaded: ' + error.message)
				}
			})
			.finally(() => {
				if (isMounted) {
					setIsLoading(false)
				}
			})

		return () => {
			isMounted = false
		}
	}, [isOpen])

	const completedQuestions = progression?.completed_questions ?? []

	function startChallenge(question) {
		const challenge = {
			id: question.slug,
			title: question.title,
			description: question.description,
			starterCode: question.starter_code,
			checks: question.checks,
		}
		setActiveChallenge(challenge)
		setChallengeDrafts(previousDrafts => ({
			...previousDrafts,
			[challenge.id]: previousDrafts[challenge.id] ?? challenge.starterCode,
		}))
	}

	function updateChallengeCode(nextCode) {
		setChallengeDrafts(previousDrafts => ({
			...previousDrafts,
			[activeChallenge.id]: nextCode,
		}))
	}

	function closeChallenge() {
		setActiveChallenge(null)
	}

	async function completeChallenge(challengeId) {
		setProgressError('')
		try {
			const savedProgress = await markMinigameCompleted(challengeId)
			setCompletedChallengeIds(savedProgress.completed_minigame_ids)
			setActiveChallenge(null)

			try {
				setProgression(await getProgressionQuestions())
			} catch (error) {
				setProgressError('Challenge saved, but progression could not be refreshed: ' + error.message)
			}
		} catch (error) {
			setProgressError('Challenge progress could not be saved: ' + error.message)
		}
	}

	async function submitAnswer(code) {
		return submitChallengeAnswer(activeChallenge.id, code)
	}

	function closeWindow() {
		setActiveChallenge(null)
		onClose()
	}

	return (
		<LearningWindow
			isOpen={isOpen}
			onClose={closeWindow}
			title={activeChallenge?.title ?? 'Challenges'}
		>
			{progressError && <p className="mb-3 text-red-300" role="alert">{progressError}</p>}
			{activeChallenge ? (
				<CodingMinigame
					key={activeChallenge.id}
					challenge={activeChallenge}
					code={challengeDrafts[activeChallenge.id] ?? activeChallenge.starterCode}
					onCodeChange={updateChallengeCode}
					onSubmit={submitAnswer}
					onPassed={completeChallenge}
					onClose={closeChallenge}
				/>
			) : (
				<section className="learning-panel">
					{isLoading ? (
						<p role="status">Loading challenges...</p>
					) : (
						<>
							<LevelChallenges
								progression={progression}
								passedChallengeIds={completedChallengeIds}
								onStart={startChallenge}
							/>
							{progression?.all_completed && (
								<p role="status">All available challenges are complete.</p>
							)}
							{completedQuestions.length > 0 && (
								<nav className="mt-6 border-t-2 border-amber-700 pt-4" aria-label="Completed challenges">
									<h3 className="mb-2 text-lg font-semibold">Replay a completed challenge</h3>
									<p className="mb-3">Choose a challenge to try again.</p>
									<ul className="flex flex-wrap gap-2">
										{completedQuestions.map(question => (
											<li key={question.slug}>
												<Button onClick={() => startChallenge(question)}>
													{question.title}
												</Button>
											</li>
										))}
									</ul>
								</nav>
							)}
						</>
					)}
				</section>
			)}
		</LearningWindow>
	)
}
