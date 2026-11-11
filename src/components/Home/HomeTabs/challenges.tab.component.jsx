import { useEffect, useState } from "react";
import { tlomApi } from "../../../api/tlom-api.client";
import {
	checkpointView,
	daysToSeconds,
	elapsedSeconds,
	formatDuration,
	isRecordBeaten,
	secondsToDays
} from "../../../domain/challenge.service";

const friendlyError = code => ({
	"INVALID_CHALLENGE_REQUEST": "Choose a name, and a checkpoint expressed in whole days.",
	"CHALLENGE_NOT_FOUND": "Challenge not found.",
	"CHALLENGE_CHECKPOINT_NOT_CONFIGURED": "This run has no checkpoint configured.",
	"CHALLENGE_CHECKPOINT_NOT_REACHED": "The checkpoint has not been reached yet."
}[code] || code);

function CheckpointEditor({challenge, busy, onSave}) {
	const [days, setDays] = useState(challenge.checkpointSeconds ? String(secondsToDays(challenge.checkpointSeconds)) : "");
	const [rewardXp, setRewardXp] = useState(String(challenge.checkpointRewardXp ?? 0));
	const highScoreDays = secondsToDays(challenge.highScoreSeconds);

	return <div className="party-form challenge-config">
		<input type="number" min="1" step="1" value={days} onChange={event => setDays(event.target.value)} placeholder="Checkpoint (days)" aria-label="Checkpoint in days" />
		<input type="number" min="0" step="1" value={rewardXp} onChange={event => setRewardXp(event.target.value)} placeholder="Reward XP" aria-label="Checkpoint reward in XP" />
		<button type="button" className="game-button game-button--secondary" disabled={busy} onClick={() => onSave(challenge, days, rewardXp)}>Save checkpoint</button>
		{highScoreDays > 0 && <button type="button" className="game-button game-button--secondary" disabled={busy} onClick={() => setDays(String(highScoreDays))}>Use high score ({highScoreDays} days)</button>}
		{challenge.checkpointSeconds && <button type="button" className="game-button game-button--secondary" disabled={busy} onClick={() => onSave(challenge, "", "0")}>Remove checkpoint</button>}
	</div>;
}

function ChallengesTabComponent() {
	const [challenges, setChallenges] = useState([]);
	const [feedback, setFeedback] = useState(null);
	const [busy, setBusy] = useState(false);
	const [name, setName] = useState("");
	const [checkpointDays, setCheckpointDays] = useState("");
	const [rewardXp, setRewardXp] = useState("100");
	const [now, setNow] = useState(() => Date.now());

	useEffect(() => {
		const timer = window.setInterval(() => setNow(Date.now()), 60000);
		return () => window.clearInterval(timer);
	}, []);

	const applyChallenge = updated => setChallenges(current => current.map(item => item.id === updated.id ? updated : item));

	const claimCheckpoint = async challenge => {
		try {
			const result = await tlomApi.claimChallengeCheckpoint(challenge.id);
			applyChallenge(result.challenge);
			if (result.awarded) setFeedback({warning: false, text: `Checkpoint reached! +${result.rewardXp} XP. The challenge run continues.`});
		} catch (error) { setFeedback({warning: true, text: friendlyError(error.message)}); }
	};

	const refresh = async () => {
		try {
			const list = await tlomApi.challenges();
			setChallenges(list);
			const due = list.find(item => checkpointView(item).claimable);
			if (due) await claimCheckpoint(due);
		} catch (error) { setFeedback({warning: true, text: friendlyError(error.message)}); }
	};

	useEffect(() => { refresh(); }, []);

	const createChallenge = async () => {
		if (!name.trim()) return;
		const checkpointSeconds = checkpointDays.trim() === "" ? null : daysToSeconds(checkpointDays);
		if (checkpointDays.trim() !== "" && checkpointSeconds === null) {
			setFeedback({warning: true, text: "A checkpoint needs at least one whole day."});
			return;
		}
		const xp = checkpointSeconds === null ? 0 : Math.max(0, Math.floor(Number(rewardXp) || 0));
		setBusy(true);
		try {
			const created = await tlomApi.createChallenge(name.trim(), checkpointSeconds, xp);
			setChallenges(current => current.concat(created));
			setName("");
			setCheckpointDays("");
			setRewardXp("100");
			setFeedback({warning: false, text: `Challenge run started: ${created.name}.`});
		} catch (error) { setFeedback({warning: true, text: friendlyError(error.message)}); } finally { setBusy(false); }
	};

	const breakRun = async challenge => {
		setBusy(true);
		try {
			const result = await tlomApi.breakChallenge(challenge.id);
			applyChallenge(result.challenge);
			const score = formatDuration(result.endedRunSeconds);
			const record = result.newHighScore
				? `New high score: ${score}.`
				: `High score stays at ${formatDuration(result.challenge.highScoreSeconds)}.`;
			const checkpoint = result.checkpointAwardedXp > 0 ? ` Checkpoint reward: +${result.checkpointAwardedXp} XP.` : "";
			setFeedback({warning: false, text: `Challenge run ended. Run score: ${score}. ${record}${checkpoint} A new run starts now.`});
		} catch (error) { setFeedback({warning: true, text: friendlyError(error.message)}); } finally { setBusy(false); }
	};

	const saveCheckpoint = async (challenge, daysValue, rewardXpValue) => {
		const checkpointSeconds = daysValue === "" ? null : daysToSeconds(daysValue);
		if (daysValue !== "" && checkpointSeconds === null) {
			setFeedback({warning: true, text: "A checkpoint needs at least one whole day."});
			return;
		}
		const xp = checkpointSeconds === null ? 0 : Math.max(0, Math.floor(Number(rewardXpValue) || 0));
		setBusy(true);
		try {
			const updated = await tlomApi.setChallengeCheckpoint(challenge.id, checkpointSeconds, xp);
			applyChallenge(updated);
			setFeedback({warning: false, text: checkpointSeconds === null ? "Checkpoint removed." : `Checkpoint set to ${formatDuration(checkpointSeconds)}.`});
		} catch (error) { setFeedback({warning: true, text: friendlyError(error.message)}); } finally { setBusy(false); }
	};

	return <section className="game-page">
		<p className="section-eyebrow">Keep it unbroken</p>
		<h2 className="game-page__heading">Challenge Runs</h2>
		<p className="game-page__intro">How long have you kept it going? The clock only stops when you break the run.</p>

		{feedback && <output className={`notice ${feedback.warning ? "notice--warning" : ""}`}>{feedback.text}</output>}

		<div className="challenge-list">
			{challenges.length === 0 && <p className="muted">No challenge runs yet. Start one below.</p>}
			{challenges.map(challenge => {
				const currentSeconds = elapsedSeconds(challenge.startedAt, now);
				const recordBeaten = isRecordBeaten(currentSeconds, challenge.highScoreSeconds);
				const checkpoint = checkpointView({...challenge, currentRunSeconds: currentSeconds});
				return <article className="game-card challenge-card" key={challenge.id}>
					<div className="split-line">
						<h3>{challenge.name}</h3>
						{recordBeaten && <span className="status-badge status-badge--completed">Record beaten</span>}
					</div>
					<div className="challenge-run">
						<span className="challenge-run__label">🔥 Current run</span>
						<strong className="challenge-run__value">{formatDuration(currentSeconds)}</strong>
					</div>
					<div className="challenge-line">
						<span>🏆 High score</span>
						<strong>{formatDuration(challenge.highScoreSeconds)}</strong>
					</div>
					{checkpoint.configured && <div className="challenge-line">
						<span>🚩 Checkpoint · {formatDuration(challenge.checkpointSeconds)}</span>
						<strong>{checkpoint.rewardXp > 0 ? `+${checkpoint.rewardXp} XP` : "No reward"}</strong>
					</div>}
					{checkpoint.configured && checkpoint.reached && !checkpoint.awarded && checkpoint.rewardXp > 0 && <button type="button" className="game-button" disabled={busy} onClick={() => claimCheckpoint(challenge)}>Checkpoint reached · claim +{checkpoint.rewardXp} XP</button>}
					{checkpoint.configured && checkpoint.awarded && <p className="muted">Checkpoint reward already claimed for this run.</p>}
					<button type="button" className="game-button game-button--secondary" disabled={busy} onClick={() => breakRun(challenge)}>Break run · start over</button>
					<CheckpointEditor key={`${challenge.id}:${challenge.checkpointSeconds}:${challenge.checkpointRewardXp}`} challenge={challenge} busy={busy} onSave={saveCheckpoint} />
				</article>;
			})}
		</div>

		<section className="game-card challenge-create">
			<h3>Start a challenge run</h3>
			<div className="party-form">
				<input type="text" value={name} onChange={event => setName(event.target.value)} placeholder="e.g. No pizza" aria-label="Challenge name" />
				<input type="number" min="1" step="1" value={checkpointDays} onChange={event => setCheckpointDays(event.target.value)} placeholder="Checkpoint days (optional)" aria-label="Checkpoint in days" />
				<input type="number" min="0" step="1" value={rewardXp} onChange={event => setRewardXp(event.target.value)} placeholder="Reward XP" aria-label="Checkpoint reward in XP" />
				<button type="button" className="game-button" disabled={busy} onClick={createChallenge}>Start run</button>
			</div>
			<p className="muted">No checkpoint means no limit: the run simply keeps counting.</p>
		</section>
	</section>;
}

export default ChallengesTabComponent;
