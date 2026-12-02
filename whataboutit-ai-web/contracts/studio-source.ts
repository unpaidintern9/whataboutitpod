/** Source-inspected Studio contract; no live host, credentials or storage operations. */
export const studioSource={repository:'unpaidintern9/WhatAboutIt',commit:'c9423e744ca668e86e631d00f7afd38eaa160a05',worker:'whataboutit-collab',binding:'EPISODE_MEDIA',bucket:'whataboutit-collab-media',mode:'source-inspected-not-connected'} as const;
export type StudioSelection='project-only'|'project-and-proxies'|'full-backup';
export type StudioAssetKind='metadata'|'timeline'|'comments'|'captions'|'markers'|'program-video'|'proxy-video'|'original-video'|'original-audio'|'export'|'other';
export interface StudioSourceAsset {id:string;kind:StudioAssetKind;relativePath:string;cloudPath?:string;contentHash:string;bytes:number}
export interface StudioManifest {version:1;revisionId:string;parentRevisionId?:string;episode:{id:string;title:string};uploadSelection?:StudioSelection;uploadOperationId?:string;assets:StudioSourceAsset[]}
export interface StudioAssetReference {episodeId:string;manifestRevision:string;assetId:string;kind:StudioAssetKind;relativePath:string;objectKey:string;readRoute:string;contentHash:string;bytes:number;legacyPath:boolean}
