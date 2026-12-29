import {LegalNotice} from './LegalNotice';
import type {Metadata,Viewport} from 'next';import './globals.css';import './production.css';import './multicharacter.css';import './details.css';import './beta.css';import './overview.css';import './news.css';import './clones.css';
export const metadata:Metadata={title:'EVE Character Control – Web-Beta',description:'Inoffizielles mobiles Kommando-Dashboard für EVE Online Charaktere',manifest:'/manifest.json',other:{'apple-mobile-web-app-capable':'yes'},appleWebApp:{capable:true,statusBarStyle:'black-translucent',title:'EVE Control'},icons:{icon:'/icons/fleet-v1-32.png',apple:'/icons/fleet-v1-180.png'}};
export const viewport:Viewport={themeColor:'#080c12',width:'device-width',initialScale:1};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="de"><body>{children}<LegalNotice/></body></html>}
import './isk-goals.css';

import './cockpit.css';

import './omega.css';

import './collapsible.css';

import './tools.css';
import './mobile-compact.css';

import './wallet.css';
