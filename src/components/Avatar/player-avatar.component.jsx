import { getAvatarLayers } from "../../domain/avatar.service";
import { AvatarSlot } from "../../models/avatar.model";

function PlayerAvatar({avatar, avatarAssets, label = "Player avatar", variant = "compact"}) {
	const layers = getAvatarLayers(avatar, avatarAssets);
	if (layers.length === 0) {
		return <div className={`player-avatar player-avatar--${variant} player-avatar--fallback`} role="img" aria-label={`${label}, appearance unavailable`}>?</div>;
	}

	const hairColor = layers.find(layer => layer.slot === AvatarSlot.HAIR_COLOR)?.color;
	const skin = layers.find(layer => layer.slot === AvatarSlot.SKIN);
	const heldItem = layers.find(layer => layer.slot === AvatarSlot.WEAPON)?.id;
	const showGrip = skin && ["weapon-staff", "weapon-bow"].includes(heldItem);

	return <div className={`player-avatar player-avatar--${variant}`} role="img" aria-label={label}>
		{layers.map(layer => {
			if (layer.slot === AvatarSlot.HAIR_COLOR) return null;
			if (hairColor && [AvatarSlot.HAIR_STYLE, AvatarSlot.FACE_HAIR].includes(layer.slot)) {
				return <span key={layer.id} className="player-avatar__tinted-layer" aria-hidden="true"
					style={{backgroundColor: hairColor, maskImage: `url("${layer.src}")`}} />;
			}
			return <img key={layer.id} src={layer.src} alt="" aria-hidden="true" />;
		})}
		{showGrip && <img className={`player-avatar__grip player-avatar__grip--${heldItem}`} src={skin.src} alt="" aria-hidden="true" />}
	</div>;
}

export default PlayerAvatar;