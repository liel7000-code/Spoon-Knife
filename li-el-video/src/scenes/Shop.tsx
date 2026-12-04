import {Easing, Interactive, interpolate, useCurrentFrame} from 'remotion';
import {Particles, Person, Speaker, TextScrim, Vignette} from '../parts';

const ShelfUnit: React.FC<{readonly x: number; readonly y: number; readonly w: number}> = ({x, y, w}) => (
	<div style={{position: 'absolute', left: x, top: y, width: w, height: 860}}>
		{[0, 1, 2, 3].map((level) => (
			<div
				key={level}
				style={{
					position: 'absolute',
					left: 0,
					top: level * 210,
					width: w,
					height: 210,
					display: 'flex',
					alignItems: 'flex-end',
					justifyContent: 'space-around',
					borderBottom: '10px solid #5b4630',
				}}
			>
				{[0, 1, 2].map((i) => (
					<Speaker key={i} w={w / 3.6} h={170} style={{filter: 'sepia(0.5) brightness(0.8)'}} />
				))}
			</div>
		))}
		<div style={{position: 'absolute', left: 0, top: 0, width: 12, height: 860, background: '#6a5238'}} />
		<div style={{position: 'absolute', right: 0, top: 0, width: 12, height: 860, background: '#6a5238'}} />
	</div>
);

const ShopInner = () => {
	const frame = useCurrentFrame();
	const walk = interpolate(frame, [0, 72], [-260, 380], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: Easing.out(Easing.quad),
	});
	const stepBob = frame < 72 ? Math.abs(Math.sin(frame * 0.35)) * 12 : 0;
	const setDown = interpolate(frame, [72, 90], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: Easing.inOut(Easing.cubic),
	});
	const pose = frame < 84 ? 'carry' : frame < 96 ? 'idle' : frame < 120 ? 'wipe' : 'idle';
	const headTurn = interpolate(frame, [118, 140], [0, -10], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	const camera = interpolate(frame, [0, 150], [1, 1.14]);
	const beamFlicker = 0.85 + Math.sin(frame * 0.11) * 0.08;

	return (
		<>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					scale: String(camera),
					transformOrigin: '55% 62%',
				}}
			>
				{/* Back wall */}
				<div
					style={{
						position: 'absolute',
						inset: 0,
						background:
							'repeating-linear-gradient(0deg, rgba(0,0,0,0.12) 0 2px, transparent 2px 64px), linear-gradient(180deg, #5a3618 0%, #3a2210 50%, #1c0f06 100%)',
					}}
				/>
				{/* High window */}
				<div
					style={{
						position: 'absolute',
						left: 650,
						top: 150,
						width: 320,
						height: 230,
						background: 'linear-gradient(180deg, #fff4d6 0%, #ffc56b 100%)',
						border: '14px solid #2a1a0c',
						boxShadow: '0 0 120px 40px rgba(255,190,100,0.45)',
						display: 'grid',
						gridTemplateColumns: '1fr 1fr 1fr',
						gap: 10,
					}}
				>
					{[0, 1, 2].map((i) => (
						<div key={i} style={{borderRight: i < 2 ? '10px solid #2a1a0c' : undefined}} />
					))}
				</div>
				{/* "SOUND RENTAL" sign */}
				<Interactive.Div
					name="Sound Rental sign"
					style={{
						position: 'absolute',
						left: 110,
						top: 220,
						width: 440,
						padding: '22px 0',
						rotate: '-3deg',
						textAlign: 'center',
						fontFamily: 'Permanent Marker',
						fontSize: 66,
						color: '#f6e7c4',
						background: 'linear-gradient(180deg, #7a4b22 0%, #5a3413 100%)',
						border: '6px solid #3a210b',
						borderRadius: 10,
						boxShadow: '0 12px 30px rgba(0,0,0,0.5)',
					}}
				>
					SOUND RENTAL
				</Interactive.Div>
				{/* Shelves */}
				<ShelfUnit x={30} y={480} w={420} />
				<ShelfUnit x={640} y={480} w={420} />
				{/* Floor */}
				<div
					style={{
						position: 'absolute',
						left: 0,
						right: 0,
						top: 1340,
						bottom: 0,
						background:
							'repeating-linear-gradient(90deg, rgba(0,0,0,0.18) 0 3px, transparent 3px 180px), linear-gradient(180deg, #3b2412 0%, #120903 100%)',
					}}
				/>
				{/* Sunbeam */}
				<div
					style={{
						position: 'absolute',
						inset: 0,
						clipPath: 'polygon(650px 160px, 970px 160px, 760px 1600px, -120px 1600px)',
						background:
							'linear-gradient(200deg, rgba(255,214,140,0.55) 0%, rgba(255,190,110,0.18) 55%, rgba(255,190,110,0) 100%)',
						mixBlendMode: 'screen',
						opacity: beamFlicker,
						filter: 'blur(8px)',
					}}
				/>
				<Particles
					frame={frame}
					seed="dust"
					count={70}
					kind="dust"
					area={{x: 150, y: 250, w: 780, h: 1200}}
					colors={['#ffe2a8', '#fff3d1']}
				/>
				{/* Speaker being carried, then set down */}
				<Speaker
					w={190}
					h={250}
					style={{
						position: 'absolute',
						left: walk + 60 + setDown * 200,
						top: 1250 - stepBob + setDown * 180,
						filter: 'sepia(0.3)',
					}}
				/>
				{/* Li El */}
				<Person
					height={720}
					pose={pose}
					variant="liel"
					rim="#ffb862"
					rimWidth={3}
					headTilt={headTurn}
					style={{position: 'absolute', left: walk, top: 940 - stepBob}}
				/>
			</div>
			<Vignette strength={0.8} />
			<TextScrim side="bottom" size={520} />
			<Interactive.Div
				name="Based on a true story"
				style={{
					position: 'absolute',
					left: 80,
					right: 80,
					bottom: 230,
					textAlign: 'center',
					fontFamily: 'Anton',
					fontSize: 60,
					letterSpacing: 10,
					color: 'white',
					textShadow: '0 0 18px rgba(0,229,255,0.9), 0 0 44px rgba(0,229,255,0.5)',
					opacity: interpolate(frame, [6, 18, 60, 70], [0, 1, 1, 0], {
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					}),
				}}
			>
				BASED ON A TRUE STORY
			</Interactive.Div>
			<Interactive.Div
				name="Li El, 18"
				style={{
					position: 'absolute',
					left: 80,
					right: 80,
					bottom: 190,
					textAlign: 'center',
					fontFamily: 'Anton',
					fontSize: 170,
					color: 'white',
					textShadow: '0 0 22px rgba(0,229,255,0.95), 0 0 60px rgba(0,229,255,0.55)',
					opacity: interpolate(frame, [78, 92], [0, 1], {
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					}),
					scale: interpolate(frame, [78, 100], [1.15, 1], {
						easing: Easing.out(Easing.cubic),
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					}),
				}}
			>
				LI EL, 18
			</Interactive.Div>
		</>
	);
};

export const Shop = Interactive.create({
	Component: ShopInner,
	layout: 'absolute-fill',
});
