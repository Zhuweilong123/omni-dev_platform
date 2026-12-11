export const tabs = {datasets:'数据集',models:'模型管理',applications:'场景应用'}
export type Tab = keyof typeof tabs
export const regionUrl = (id:string, tab:Tab='datasets')=>'#/regions/'+id+'/'+tab
