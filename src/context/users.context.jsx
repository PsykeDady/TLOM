import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AvatarSlot, createAvatarAsset, createPlayerAvatar } from "../models/avatar.model";
import { createPlayerProfile } from "../models/player-profile.model";
import { DEFAULT_AVATAR_SELECTION, updatePlayerAvatarSelection } from "../domain/avatar.service";
import { tlomApi } from "../api/tlom-api.client";

const DEFAULT_AVATAR = createPlayerAvatar({selected: DEFAULT_AVATAR_SELECTION});

function playerProfile(player) {
	const rawSelection = player.avatar ? {
		[AvatarSlot.BODY]: player.avatar.body,
		[AvatarSlot.EYES]: player.avatar.eyes,
		[AvatarSlot.TOP]: player.avatar.top,
		[AvatarSlot.HAIR]: player.avatar.hair,
		[AvatarSlot.HAIR_STYLE]: player.avatar.hairStyle,
		[AvatarSlot.FACE_HAIR]: player.avatar.faceHair,
		[AvatarSlot.HAIR_COLOR]: player.avatar.hairColor,
		[AvatarSlot.SKIN]: player.avatar.skin,
		[AvatarSlot.HAT]: player.avatar.hat,
		[AvatarSlot.LOWER]: player.avatar.lower,
		[AvatarSlot.SHOES]: player.avatar.shoes,
		[AvatarSlot.WEAPON]: player.avatar.weapon
	} : DEFAULT_AVATAR.selected;
	return createPlayerProfile({id: player.id, displayName: player.displayName,
		avatar: createPlayerAvatar({selected: rawSelection})});
}

export const PlayerContext = React.createContext({
	profile: null,
	avatarAssets: [],
	avatarCatalog: null,
	avatarLoadFailed: false,
	reloadAvatarEditor: () => {},
	selectAvatarAsset: async () => {},
	resetAvatar: async () => {}
});

function PlayerProvider(props) {
	const [profile, setProfile] = useState(null);
	const [avatarCatalog, setAvatarCatalog] = useState(null);
	const [avatarAssets, setAvatarAssets] = useState([]);
	const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);
	const [loadAttempt, setLoadAttempt] = useState(0);

	const reloadAvatarEditor = useCallback(() => {
		setAvatarLoadFailed(false);
		setAvatarCatalog(null);
		setLoadAttempt(attempt => attempt + 1);
	}, []);

	useEffect(() => {
		let active = true;
		const reportFailure = () => { if (active) setAvatarLoadFailed(true); };

		tlomApi.me()
			.then(player => { if (active) setProfile(playerProfile(player)); })
			.catch(reportFailure);
		tlomApi.avatarCatalog()
			.then(catalog => {
				if (!active) return;
				if (!catalog?.slots?.length) throw new Error("EMPTY_AVATAR_CATALOG");
				const assets = catalog.slots.flatMap(slot => slot.assets.map((asset, index) => createAvatarAsset({
					id: asset.id,
					slot: slot.id,
					src: asset.svg ? `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(asset.svg)}` : tlomApi.avatarAssetUrl(asset.id),
					order: index,
					color: asset.color,
					label: asset.labelKey ?? asset.label
				})));
				setAvatarCatalog(catalog);
				setAvatarAssets(assets);
			})
			.catch(reportFailure);

		return () => { active = false; };
	}, [loadAttempt]);

	const saveAvatar = useCallback(async ({selected}) => {
		const player = await tlomApi.updateAvatar({
			body: selected.BODY, eyes: selected.EYES, top: selected.TOP, hair: selected.HAIR,
			hairStyle: selected.HAIR_STYLE, faceHair: selected.FACE_HAIR, hairColor: selected.HAIR_COLOR,
			skin: selected.SKIN, hat: selected.HAT, lower: selected.LOWER,
			shoes: selected.SHOES, weapon: selected.WEAPON
		});
		setProfile(playerProfile(player));
	}, []);

	const selectAvatarAsset = useCallback((slot, assetId) => {
		const selection = Object.fromEntries(Object.entries(DEFAULT_AVATAR_SELECTION).map(([part, fallback]) => {
			const saved = profile?.avatar?.selected[part];
			const available = avatarAssets.some(asset => asset.slot === part && asset.id === saved);
			return [part, available ? saved : fallback];
		}));
		const nextAvatar = updatePlayerAvatarSelection(createPlayerAvatar({selected: selection}), avatarAssets, slot, assetId);
		nextAvatar.selected.HAIR = nextAvatar.selected.HAIR_STYLE;
		return saveAvatar(nextAvatar);
	}, [profile, avatarAssets, saveAvatar]);

	const resetAvatar = useCallback(() => saveAvatar(DEFAULT_AVATAR), [saveAvatar]);

	const value = useMemo(() => ({
		profile, avatarAssets, avatarCatalog, avatarLoadFailed, reloadAvatarEditor, selectAvatarAsset, resetAvatar
	}), [profile, avatarAssets, avatarCatalog, avatarLoadFailed, reloadAvatarEditor, selectAvatarAsset, resetAvatar]);

	return <PlayerContext.Provider value={value}>{props.children}</PlayerContext.Provider>;
}

export default PlayerProvider;
