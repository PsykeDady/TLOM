import { AvatarRenderOrder, AvatarSlot, createPlayerAvatar } from "../models/avatar.model";

export const DEFAULT_AVATAR_SELECTION = {
	[AvatarSlot.BODY]: "body-farmer",
	[AvatarSlot.EYES]: "eyes-brown",
	[AvatarSlot.TOP]: "top-farmer",
	[AvatarSlot.HAIR]: "hair-short",
	[AvatarSlot.HAIR_STYLE]: "hair-short",
	[AvatarSlot.FACE_HAIR]: "face-clean",
	[AvatarSlot.HAIR_COLOR]: "hair-brown",
	[AvatarSlot.SKIN]: "skin-medium",
	[AvatarSlot.HAT]: "hat-none",
	[AvatarSlot.LOWER]: "lower-farmer",
	[AvatarSlot.SHOES]: "shoes-brown",
	[AvatarSlot.WEAPON]: "weapon-none"
};

export function coversLowerOutfit(avatar) {
	return ["top-apprentice", "top-mage"].includes(avatar?.selected?.TOP);
}

export function getAvatarLayers(avatar, avatarAssets) {
	const selected = avatar?.selected ?? {};
	const assetsById = new Map((Array.isArray(avatarAssets) ? avatarAssets : []).map(asset => [asset.id, asset]));

	const hat = assetsById.get(selected.HAT);
	const wearsHat = hat?.slot === AvatarSlot.HAT && hat.id !== "hat-none";

	return AvatarRenderOrder
		.filter(slot => !(slot === AvatarSlot.LOWER && coversLowerOutfit(avatar))
			&& !(wearsHat && [AvatarSlot.HAIR, AvatarSlot.HAIR_STYLE].includes(slot)))
		.map((slot, slotIndex) => ({asset: assetsById.get(selected[slot]), slot, slotIndex}))
		.filter(({asset, slot}) => asset?.slot === slot)
		.sort((left, right) => left.slotIndex - right.slotIndex || left.asset.order - right.asset.order)
		.map(({asset}) => asset);
}

export function updatePlayerAvatarSelection(avatar, avatarAssets, slot, assetId) {
	const asset = (Array.isArray(avatarAssets) ? avatarAssets : []).find(item => item.id === assetId);
	if (!AvatarRenderOrder.includes(slot) || !asset || asset.slot !== slot) {
		return avatar;
	}

	return createPlayerAvatar({selected: {...avatar.selected, [slot]: assetId}});
}

export function isAvatarSelectionConforming(avatar, avatarAssets = []) {
	const selected = avatar?.selected ?? {};
	const assetsById = new Map((Array.isArray(avatarAssets) ? avatarAssets : []).map(asset => [asset.id, asset]));
	return Object.entries(DEFAULT_AVATAR_SELECTION).every(([slot]) => {
		if (slot === AvatarSlot.HAIR || slot === AvatarSlot.BODY) return true;
		const assetId = selected[slot];
		return typeof assetId === "string" && assetsById.get(assetId)?.slot === slot;
	});
}