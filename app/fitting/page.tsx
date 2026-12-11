import {FittingWorkspace} from '../FittingWorkspace';
export default async function FittingPage({searchParams}:{searchParams:Promise<{characterId?:string}>}){
 const params=await searchParams;const characterId=params.characterId&&/^\d+$/.test(params.characterId)?params.characterId:'';
 return <main className="app-shell"><a href="/">Zur Charakterübersicht</a><FittingWorkspace characterId={characterId} name={characterId?'Ausgewählter Charakter':''}/></main>;
}
