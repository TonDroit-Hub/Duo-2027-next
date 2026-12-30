import type { Metadata, Viewport } from 'next';
import './globals.css';
export const metadata: Metadata = {
 title:'DUO 2027', description:'Votre compagnon d’entraînement en couple pour 2027.',
 manifest:'/manifest.webmanifest',
 appleWebApp:{capable:true,title:'DUO 2027',statusBarStyle:'black-translucent'},
 icons:{apple:'/icons/apple-touch-icon.png'},
 robots:{index:false,follow:false},
};
export const viewport: Viewport = {width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#f1f5ee'};
export default function RootLayout({children}:{children:React.ReactNode}) {
 return <html lang="fr-CA"><body>{children}</body></html>;
}
