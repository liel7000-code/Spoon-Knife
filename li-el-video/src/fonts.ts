import {continueRender, delayRender, staticFile} from 'remotion';

// Fonts are bundled in public/fonts (SIL Open Font License) so rendering works offline.
const fonts: Array<{family: string; file: string; weight: string; style: string}> = [
	{family: 'Anton', file: 'anton-latin-400-normal.woff2', weight: '400', style: 'normal'},
	{family: 'Inter', file: 'inter-latin-500-normal.woff2', weight: '500', style: 'normal'},
	{family: 'Inter', file: 'inter-latin-700-normal.woff2', weight: '700', style: 'normal'},
	{family: 'Inter', file: 'inter-latin-500-italic.woff2', weight: '500', style: 'italic'},
	{family: 'Inter', file: 'inter-latin-700-italic.woff2', weight: '700', style: 'italic'},
	{family: 'Permanent Marker', file: 'permanent-marker-latin-400-normal.woff2', weight: '400', style: 'normal'},
];

if (typeof document !== 'undefined') {
	const handle = delayRender('Loading fonts');
	Promise.all(
		fonts.map(async ({family, file, weight, style}) => {
			const face = new FontFace(family, `url(${staticFile(`fonts/${file}`)}) format('woff2')`, {weight, style});
			await face.load();
			document.fonts.add(face);
		}),
	)
		.then(() => continueRender(handle))
		.catch((err) => {
			console.error(err);
			continueRender(handle);
		});
}
