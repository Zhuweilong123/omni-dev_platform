// Fill each slot only with released resources for the matching device.
// Example shape: {url: './hardware/...', version: '...', platform: '...'}
type Release={url:string;version:string;platform?:string}
export const resourceLabels={
 sdk:'SDK 开发包',api:'API 参考',protocol:'通信协议',sample:'实机示例工程'
}
export type ResourceKey=keyof typeof resourceLabels
export const deviceResources:Record<string,Partial<Record<ResourceKey,Release>>>={
 'omni-bci-8':{},
 'omni-bci-32':{},
 'omni-bci-64':{},
 'vehicle-headband':{},
 'semg-wristband':{}
}
