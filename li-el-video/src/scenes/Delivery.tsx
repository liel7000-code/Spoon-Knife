import {Easing, Interactive, interpolate, random, useCurrentFrame} from 'remotion';
import {CYAN, Haze, MAGENTA, Speaker, TextScrim, Vignette} from '../parts';

const CUT = 72;

const City: React.FC<{readonly frame: number}> = ({frame}) => {
	const offset = (frame * 3) % 1400;
	return (
		<div style={{position: 'absolute', left: -offset, top: 560, width: 2800, height: 700}}>
			{new Array(28).fill(true).map((_, i) => {
				const h = 260 + random(`b-h-${i % 14}`) * 420;
				const w = 80 + random(`b-w-${i % 14}`) * 80;
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: i * 100,
							bottom: 0,
							width: w,
							height: h,
							background: '#0a0e22',
							backgroundImage:
								'radial-gradient(circle, rgba(255,200,120,0.75) 0 3px, transparent 4px)',
							backgroundSize: '26px 34px',
							opacity: 0.85,
						}}
					/>
				);
			})}
		</div>
	);
};

const Van: React.FC<{readonly frame: number}> = ({frame}) => {
	const bounce = Math.sin(frame * 0.9) * 3;
	return (
		<div style={{position: 'absolute', left: 150, top: 1010 + bounce, width: 780, height: 380}}>
			{/* Cargo body */}
			<div
				style={{
					position: 'absolute',
					left: 0,
					top: 0,
					width: 560,
					height: 300,
					borderRadius: '18px 6px 6px 18px',
					background: 'linear-gradient(180deg, #f3f1ea 0%, #c9cbd2 60%, #8f939e 100%)',
					boxShadow: 'inset 0 18px 30px rgba(255,170,80,0.35)',
				}}
			/>
			{/* Back windows with speakers inside */}
			{[0, 1].map((i) => (
				<div
					key={i}
					style={{
						position: 'absolute',
						left: 40 + i * 240,
						top: 36,
						width: 210,
						height: 140,
						background: '#121620',
						borderRadius: 10,
						overflow: 'hidden',
						display: 'flex',
						alignItems: 'flex-end',
						justifyContent: 'space-around',
						border: '4px solid #6b6f78',
					}}
				>
					<Speaker w={80} h={110} />
					<Speaker w={80} h={110} />
				</div>
			))}
			{/* Cab */}
			<div
				style={{
					position: 'absolute',
					left: 548,
					top: 80,
					width: 220,
					height: 220,
					borderRadius: '10px 80px 14px 6px',
					background: 'linear-gradient(180deg, #f3f1ea 0%, #c9cbd2 60%, #8f939e 100%)',
				}}
			/>
			<div
				style={{
					position: 'absolute',
					left: 590,
					top: 100,
					width: 140,
					height: 90,
					borderRadius: '6px 60px 6px 6px',
					background: 'linear-gradient(135deg, #2a3550 0%, #0b0f1a 100%)',
				}}
			/>
			{/* Headlight beam */}
			<div
				style={{
					position: 'absolute',
					left: 760,
					top: 200,
					width: 600,
					height: 160,
					clipPath: 'polygon(0 35%, 100% 0, 100% 100%, 0 65%)',
					background: 'linear-gradient(90deg, rgba(255,240,200,0.75), rgba(255,240,200,0))',
					filter: 'blur(6px)',
				}}
			/>
			{/* Wheels */}
			{[110, 600].map((x) => (
				<div
					key={x}
					style={{
						position: 'absolute',
						left: x,
						top: 250,
						width: 120,
						height: 120,
						borderRadius: '50%',
						background:
							'conic-gradient(#555 0 10%, #1a1a1a 10% 25%, #555 25% 35%, #1a1a1a 35% 50%, #555 50% 60%, #1a1a1a 60% 75%, #555 75% 85%, #1a1a1a 85%)',
						border: '22px solid #0a0a0a',
						rotate: `${frame * 24}deg`,
					}}
				/>
			))}
		</div>
	);
};

const ExteriorShot: React.FC<{readonly frame: number}> = ({frame}) => {
	const push = interpolate(frame, [0, CUT], [1, 1.08]);
	return (
		<div style={{position: 'absolute', inset: 0, scale: String(push), transformOrigin: '50% 60%'}}>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					background: 'linear-gradient(180deg, #03040c 0%, #0b1030 55%, #160f24 100%)',
				}}
			/>
			<City frame={frame} />
			{/* Road */}
			<div
				style={{
					position: 'absolute',
					left: 0,
					right: 0,
					top: 1260,
					height: 420,
					background: 'linear-gradient(180deg, #15151c 0%, #08080c 100%)',
				}}
			/>
			<div
				style={{
					position: 'absolute',
					left: -((frame * 40) % 240),
					top: 1470,
					width: 2400,
					height: 14,
					backgroundImage: 'linear-gradient(90deg, #d9b04a 0 120px, transparent 120px 240px)',
					backgroundSize: '240px 14px',
					opacity: 0.8,
				}}
			/>
			{/* Streetlights passing by */}
			{[0, 1, 2].map((i) => {
				const x = 1300 - ((frame * 26 + i * 520) % 1560);
				return (
					<div key={i} style={{position: 'absolute', left: x, top: 640}}>
						<div style={{position: 'absolute', left: 0, top: 0, width: 12, height: 640, background: '#1b1b22'}} />
						<div
							style={{
								position: 'absolute',
								left: -260,
								top: 0,
								width: 540,
								height: 700,
								clipPath: 'polygon(44% 0, 56% 0, 100% 100%, 0 100%)',
								background:
									'linear-gradient(180deg, rgba(255,170,70,0.55) 0%, rgba(255,150,60,0.05) 100%)',
								mixBlendMode: 'screen',
							}}
						/>
						<div
							style={{
								position: 'absolute',
								left: -16,
								top: -10,
								width: 44,
								height: 22,
								borderRadius: '50%',
								background: '#ffcf8a',
								boxShadow: '0 0 60px 30px rgba(255,160,60,0.6)',
							}}
						/>
					</div>
				);
			})}
			<Van frame={frame} />
		</div>
	);
};

const InteriorShot: React.FC<{readonly frame: number}> = ({frame}) => {
	const local = frame - CUT;
	const push = interpolate(local, [0, 78], [1, 1.16]);
	const bass = interpolate(local, [0, 78], [0.25, 1]);
	const passing = Math.max(0, Math.sin((local / 26) * Math.PI * 2));
	return (
		<div style={{position: 'absolute', inset: 0, scale: String(push), transformOrigin: '62% 58%'}}>
			<div style={{position: 'absolute', inset: 0, background: '#04050b'}} />
			{/* Windshield */}
			<div
				style={{
					position: 'absolute',
					left: 60,
					top: 220,
					width: 960,
					height: 640,
					borderRadius: '40px 40px 12px 12px',
					overflow: 'hidden',
					background: 'linear-gradient(180deg, #050918 0%, #11183a 60%, #24183a 100%)',
					border: '18px solid #0c0d12',
				}}
			>
				{/* Distant rave glow with bass rings */}
				{[0, 1, 2, 3].map((i) => {
					const p = ((local / 18 + i / 4) % 1 + 1) % 1;
					return (
						<div
							key={i}
							style={{
								position: 'absolute',
								left: 640 - p * 420,
								top: 430 - p * 250,
								width: p * 840,
								height: p * 500,
								borderRadius: '50%',
								border: `${4 + bass * 6}px solid ${i % 2 ? MAGENTA : CYAN}`,
								opacity: (1 - p) * bass,
								boxShadow: `0 0 30px ${i % 2 ? MAGENTA : CYAN}`,
							}}
						/>
					);
				})}
				<div
					style={{
						position: 'absolute',
						left: 520,
						top: 380,
						width: 240,
						height: 100,
						borderRadius: '50%',
						background: `radial-gradient(ellipse, ${MAGENTA} 0%, transparent 70%)`,
						opacity: 0.5 + bass * 0.5,
						filter: 'blur(10px)',
					}}
				/>
				{/* Road lines rushing toward camera */}
				<div
					style={{
						position: 'absolute',
						left: 0,
						right: 0,
						top: 470,
						bottom: 0,
						background: '#08080d',
						clipPath: 'polygon(46% 0, 54% 0, 100% 100%, 0 100%)',
					}}
				/>
			</div>
			{/* Li El profile, lit by passing lights */}
			<svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
				<defs>
					<linearGradient id="passing" x1="0" x2="1" y1="0" y2="0">
						<stop offset="0" stopColor="#ff9a3c" stopOpacity={0} />
						<stop offset="0.5" stopColor="#ffb05e" stopOpacity={0.85 * passing} />
						<stop offset="1" stopColor="#ff9a3c" stopOpacity={0} />
					</linearGradient>
				</defs>
				<g stroke="#ffae5a" strokeOpacity={0.35 + passing * 0.65} strokeWidth={5} strokeLinejoin="round">
					{/* Shoulder & hoodie */}
					<path d="M80 1920 L80 1420 Q120 1250 340 1210 L560 1200 Q760 1230 820 1420 L840 1920 Z" fill="#06070c" />
					{/* Neck */}
					<path d="M380 1230 L380 1120 L560 1110 L580 1220 Z" fill="#06070c" />
					{/* Head profile facing right */}
					<path
						d="M300 960 C300 820 400 740 520 740 C630 740 690 820 698 900 L730 968 L702 982 L708 1020 C712 1060 690 1080 660 1086 L650 1130 L560 1160 L400 1170 C340 1140 300 1060 300 960 Z"
						fill="#06070c"
					/>
					{/* Cap with brim pointing forward */}
					<path
						d="M286 940 C280 800 390 700 520 704 C630 708 700 780 706 860 L820 884 L812 904 L300 940 Z"
						fill="#030305"
					/>
				</g>
				<path
					d="M300 960 C300 820 400 740 520 740 C630 740 690 820 698 900 L730 968 L702 982 L708 1020 C712 1060 690 1080 660 1086 L650 1130 L560 1160 L400 1170 C340 1140 300 1060 300 960 Z"
					fill="url(#passing)"
					style={{mixBlendMode: 'screen'}}
				/>
				{/* Eye glint */}
				<ellipse cx={640} cy={935} rx={9} ry={6} fill="#fff" opacity={0.55 + passing * 0.45} />
				<circle cx={641} cy={935} r={3} fill={MAGENTA} opacity={bass} />
				{/* Steering wheel */}
				<ellipse cx={860} cy={1500} rx={240} ry={300} fill="none" stroke="#111118" strokeWidth={46} />
				<ellipse cx={860} cy={1500} rx={240} ry={300} fill="none" stroke="#ffae5a" strokeOpacity={0.25 + passing * 0.4} strokeWidth={3} />
			</svg>
		</div>
	);
};

const DeliveryInner = () => {
	const frame = useCurrentFrame();
	return (
		<>
			{frame < CUT ? <ExteriorShot frame={frame} /> : <InteriorShot frame={frame} />}
			<Haze frame={frame} color="rgba(40,60,140,0.5)" opacity={0.4} seed="night" />
			<Vignette strength={0.85} />
			<TextScrim side="bottom" size={500} />
			<Interactive.Div
				name="Until one night"
				style={{
					position: 'absolute',
					left: 80,
					right: 80,
					bottom: 220,
					textAlign: 'center',
					fontFamily: 'Anton',
					fontSize: 116,
					color: 'white',
					textShadow: '0 0 20px rgba(255,43,214,0.95), 0 0 56px rgba(255,43,214,0.55)',
					opacity: interpolate(frame, [18, 34, 132, 148], [0, 1, 1, 0], {
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					}),
					translate: interpolate(frame, [18, 40], ['0px 40px', '0px 0px'], {
						easing: Easing.out(Easing.cubic),
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					}),
				}}
			>
				Until one night...
			</Interactive.Div>
		</>
	);
};

export const Delivery = Interactive.create({
	Component: DeliveryInner,
	layout: 'absolute-fill',
});
