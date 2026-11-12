import { useCallback, useContext, useEffect, useState } from "react";
import { tlomApi } from "../../../api/tlom-api.client";
import { LocalizationContext } from "../../../context/localization.context";
import DurationInput from "../../misc/duration.input.component";
import {
	checkpointView,
	durationText,
	durationToSeconds,
	elapsedSeconds,
	isRecordBeaten,
	splitDuration
} from "../../../domain/challenge.service";

function CheckpointEditor({challenge, busy, onSave}) {
	const {t} = useContext(LocalizationContext);
	const initial = splitDuration(challenge.checkpointSeconds ?? 0);
	const [amount, setAmount] = useState(challenge.checkpointSeconds ? String(initial.amount) : "");
	const [unit, setUnit] = useState(challenge.checkpointSeconds ? initial.unit : "days");
	const [rewardXp, setRewardXp] = useState(String(challenge.checkpointRewardXp ?? 0));
	const highScore = splitDuration(challenge.highScoreSeconds);

	return <div className="challenge-config">
		<DurationInput label={t("challenges.checkpointLabel")} amount={amount} unit={unit} onAmountChange={setAmount} onUnitChange={setUnit} disabled={busy} allowEmpty />
		<input type="number" min="0" step="1" className="challenge-config__xp" value={rewardXp} disabled={busy} onChange={event => setRewardXp(event.target.value)} placeholder={t("challenges.rewardLabel")} aria-label={t("challenges.rewardLabel")} />
		<div className="task-actions">
			<button type="button" className="game-button game-button--secondary" disabled={busy} onClick={() => onSave(challenge, amount, unit, rewardXp)}>{t("challenges.saveCheckpoint")}</button>
			{challenge.highScoreSeconds > 0 && <button type="button" className="game-button game-button--secondary" disabled={busy} onClick={() => { setAmount(String(highScore.amount)); setUnit(highScore.unit); }}>{t("challenges.useHighScore", {duration: durationText(challenge.highScoreSeconds, t)})}</button>}
			{challenge.checkpointSeconds > 0 && <button type="button" className="game-button game-button--secondary" disabled={busy} onClick={() => onSave(challenge, "", unit, "0")}>{t("challenges.removeCheckpoint")}</button>}
		</div>
	</div>;
}

function ChallengesTabComponent() {
	const {t} = useContext(LocalizationContext);
	const [challenges, setChallenges] = useState([]);
	const [feedback, setFeedback] = useState(null);
	const [busy, setBusy] = useState(false);
	const [name, setName] = useState("");
	const [checkpointAmount, setCheckpointAmount] = useState("");
	const [checkpointUnit, setCheckpointUnit] = useState("days");
	const [rewardXp, setRewardXp] = useState("100");
	const [now, setNow] = useState(() => Date.now());

	useEffect(() => {
		const timer = window.setInterval(() => setNow(Date.now()), 60000);
		return () => window.clearInterval(timer);
	}, []);

	const friendlyError = useCallback(code => { const key = `challenges.error.${code}`; const text = t(key); return text === key ? code : text; }, [t]);

	const applyChallenge = useCallback(updated => setChallenges(current => current.map(item => item.id === updated.id ? updated : item)), []);

	const claimCheckpoint = useCallback(async challenge => {
		try {
			const result = await tlomApi.claimChallengeCheckpoint(challenge.id);
			applyChallenge(result.challenge);
			if (result.awarded) setFeedback({warning: false, text: t("challenges.claimed", {amount: result.rewardXp})});
		} catch (error) { setFeedback({warning: true, text: friendlyError(error.message)}); }
	}, [applyChallenge, friendlyError, t]);

	const refresh = useCallback(async () => {
		try {
			const list = await tlomApi.challenges();
			setChallenges(list);
			const due = list.find(item => checkpointView(item).claimable);
			if (due) await claimCheckpoint(due);
		} catch (error) { setFeedback({warning: true, text: friendlyError(error.message)}); }
	}, [claimCheckpoint, friendlyError]);

	useEffect(() => { refresh(); }, [refresh]);

	const createChallenge = async () => {
		if (!name.trim()) return;
		const checkpointSeconds = checkpointAmount.trim() === "" ? null : durationToSeconds(checkpointAmount, checkpointUnit);
		if (checkpointAmount.trim() !== "" && checkpointSeconds === null) {
			setFeedback({warning: true, text: t("challenges.invalidCheckpoint")});
			return;
		}
		const xp = checkpointSeconds === null ? 0 : Math.max(0, Math.floor(Number(rewardXp) || 0));
		setBusy(true);
		try {
			const created = await tlomApi.createChallenge(name.trim(), checkpointSeconds, xp);
			setChallenges(current => current.concat(created));
			setName("");
			setCheckpointAmount("");
			setRewardXp("100");
			setFeedback({warning: false, text: t("challenges.started", {name: created.name})});
		} catch (error) { setFeedback({warning: true, text: friendlyError(error.message)}); } finally { setBusy(false); }
	};

	const breakRun = async challenge => {
		setBusy(true);
		try {
			const result = await tlomApi.breakChallenge(challenge.id);
			applyChallenge(result.challenge);
			const score = durationText(result.endedRunSeconds, t);
			const record = result.newHighScore ? t("challenges.breakRecord", {score}) : t("challenges.breakNoRecord", {score: durationText(result.challenge.highScoreSeconds, t)});
			const checkpoint = result.checkpointAwardedXp > 0 ? ` ${t("challenges.breakCheckpoint", {amount: result.checkpointAwardedXp})}` : "";
			setFeedback({warning: false, text: `${t("challenges.breakIntro", {score})} ${record}${checkpoint}`});
		} catch (error) { setFeedback({warning: true, text: friendlyError(error.message)}); } finally { setBusy(false); }
	};

	const saveCheckpoint = async (challenge, amountValue, unit, rewardXpValue) => {
		const checkpointSeconds = amountValue === "" ? null : durationToSeconds(amountValue, unit);
		if (amountValue !== "" && checkpointSeconds === null) {
			setFeedback({warning: true, text: t("challenges.invalidCheckpoint")});
			return;
		}
		const xp = checkpointSeconds === null ? 0 : Math.max(0, Math.floor(Number(rewardXpValue) || 0));
		setBusy(true);
		try {
			const updated = await tlomApi.setChallengeCheckpoint(challenge.id, checkpointSeconds, xp);
			applyChallenge(updated);
			setFeedback({warning: false, text: checkpointSeconds === null ? t("challenges.checkpointRemoved") : t("challenges.checkpointSet", {duration: durationText(checkpointSeconds, t)})});
		} catch (error) { setFeedback({warning: true, text: friendlyError(error.message)}); } finally { setBusy(false); }
	};

	return <section className="game-page">
		<p className="section-eyebrow">{t("challenges.eyebrow")}</p>
		<h2 className="game-page__heading">{t("challenges.title")}</h2>
		<p className="game-page__intro">{t("challenges.intro")}</p>

		{feedback && <output className={`notice ${feedback.warning ? "notice--warning" : ""}`}>{feedback.text}</output>}

		<div className="challenge-list">
			{challenges.length === 0 && <p className="muted">{t("challenges.empty")}</p>}
			{challenges.map(challenge => {
				const currentSeconds = elapsedSeconds(challenge.startedAt, now);
				const recordBeaten = isRecordBeaten(currentSeconds, challenge.highScoreSeconds);
				const checkpoint = checkpointView({...challenge, currentRunSeconds: currentSeconds});
				return <article className="game-card challenge-card" key={challenge.id}>
					<div className="split-line">
						<h3>{challenge.name}</h3>
						{recordBeaten && <span className="status-badge status-badge--completed">{t("challenges.recordBeaten")}</span>}
					</div>
					<div className="challenge-run">
						<span className="challenge-run__label">🔥 {t("challenges.currentRun")}</span>
						<strong className="challenge-run__value">{durationText(currentSeconds, t)}</strong>
					</div>
					<div className="challenge-line">
						<span>🏆 {t("challenges.highScore")}</span>
						<strong>{durationText(challenge.highScoreSeconds, t)}</strong>
					</div>
					{checkpoint.configured && <div className="challenge-line">
						<span>🚩 {t("challenges.checkpoint")} · {durationText(challenge.checkpointSeconds, t)}</span>
						<strong>{checkpoint.rewardXp > 0 ? `+${checkpoint.rewardXp} XP` : t("challenges.noReward")}</strong>
					</div>}
					{checkpoint.configured && checkpoint.reached && !checkpoint.awarded && checkpoint.rewardXp > 0 && <button type="button" className="game-button" disabled={busy} onClick={() => claimCheckpoint(challenge)}>{t("challenges.claim", {amount: checkpoint.rewardXp})}</button>}
					{checkpoint.configured && checkpoint.awarded && <p className="muted">{t("challenges.alreadyClaimed")}</p>}
					<button type="button" className="game-button game-button--secondary" disabled={busy} onClick={() => breakRun(challenge)}>{t("challenges.break")}</button>
					<CheckpointEditor key={`${challenge.id}:${challenge.checkpointSeconds}:${challenge.checkpointRewardXp}`} challenge={challenge} busy={busy} onSave={saveCheckpoint} />
				</article>;
			})}
		</div>

		<section className="game-card challenge-create">
			<h3>{t("challenges.startTitle")}</h3>
			<input type="text" value={name} onChange={event => setName(event.target.value)} placeholder={t("challenges.namePlaceholder")} aria-label={t("challenges.nameLabel")} />
			<DurationInput label={t("challenges.checkpointLabel")} amount={checkpointAmount} unit={checkpointUnit} onAmountChange={setCheckpointAmount} onUnitChange={setCheckpointUnit} disabled={busy} allowEmpty />
			<input type="number" min="0" step="1" value={rewardXp} onChange={event => setRewardXp(event.target.value)} placeholder={t("challenges.rewardLabel")} aria-label={t("challenges.rewardLabel")} />
			<button type="button" className="game-button" disabled={busy} onClick={createChallenge}>{t("challenges.start")}</button>
			<p className="muted">{t("challenges.noCheckpointHint")}</p>
		</section>
	</section>;
}

export default ChallengesTabComponent;
