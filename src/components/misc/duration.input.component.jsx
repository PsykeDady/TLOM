import { useContext } from "react";
import { LocalizationContext } from "../../context/localization.context";
import { DURATION_UNITS } from "../../domain/challenge.service";

export default function DurationInput({label, amount, unit, onAmountChange, onUnitChange, disabled = false, allowEmpty = false}) {
	const {t} = useContext(LocalizationContext);

	return <div className="duration-input">
		{label && <span className="duration-input__label">{label}</span>}
		<div className="duration-input__row">
			<input
				type="number"
				min="1"
				step="1"
				inputMode="numeric"
				value={amount}
				disabled={disabled}
				placeholder={allowEmpty ? t("common.optional") : undefined}
				onChange={event => onAmountChange(event.target.value)}
				aria-label={label ?? t("duration.amount")}
			/>
			<div className="unit-switch" role="group" aria-label={t("duration.unit")}>
				{DURATION_UNITS.map(option => <button
					type="button"
					key={option}
					className="unit-switch__option"
					aria-pressed={unit === option}
					disabled={disabled}
					onClick={() => onUnitChange(option)}
				>{t(`duration.unit.${option}`)}</button>)}
			</div>
		</div>
	</div>;
}
