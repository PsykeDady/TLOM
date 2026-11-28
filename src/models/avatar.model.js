export const AvatarSlot = {
	SKIN: "SKIN",
	BODY: "BODY",
	EYES: "EYES",
	TOP: "TOP",
	HAIR: "HAIR",
	HAIR_COLOR: "HAIR_COLOR",
	HAIR_STYLE: "HAIR_STYLE",
	FACE_HAIR: "FACE_HAIR",
	HAT: "HAT",
	LOWER: "LOWER",
	SHOES: "SHOES",
	WEAPON: "WEAPON"
};

export const AvatarRenderOrder = [
	AvatarSlot.BODY,
	AvatarSlot.SKIN,
	AvatarSlot.EYES,
	AvatarSlot.TOP,
	AvatarSlot.LOWER,
	AvatarSlot.SHOES,
	AvatarSlot.HAIR_COLOR,
	AvatarSlot.HAIR,
	AvatarSlot.HAIR_STYLE,
	AvatarSlot.FACE_HAIR,
	AvatarSlot.HAT,
	AvatarSlot.WEAPON
];

export function createAvatarAsset({id, slot, src, order = 0, label = "", color}) {
	if (typeof id !== "string" || id.length === 0 || !AvatarRenderOrder.includes(slot) || typeof src !== "string" || src.length === 0) {
		throw new TypeError("An AvatarAsset requires a stable id, valid slot, and source.");
	}

	return {id, slot, src, order, label, color};
}

export function createPlayerAvatar({selected = {}} = {}) {
	return {selected: {...selected}};
}