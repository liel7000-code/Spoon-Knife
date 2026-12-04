import {Easing, Interactive, interpolate, random, useCurrentFrame} from 'remotion';
import {
	beatPhase,
	beatPunch,
	BEAT,
	Crowd,
	CYAN,
	Haze,
	Lasers,
	MAGENTA,
	Particles,
	Speaker,
	TextScrim,
	Vignette,
} from '../parts';

const CUT = 96;

const CrowdShot: React.FC<{readonly frame: number}> = ({frame}) => {
	const punch = beatPunch(frame);
	const beatIndex = Math.floor(frame / BEAT);
	const shakeX = (random(`sx-${beatIndex}`) - 0.5) * 22 * punch;
	const shakeY = (random(`sy-${beatIndex}`) - 0.5) * 22 * punch;
	// Whip pan toward the side of the stage right before the cut.
	const whip = interpolate(frame, [80, CUT], [0, -900], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: Easing.in(Easing.cubic),
	});
	const blur = interpolate(frame, [82, CUT], [0, 30], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	return (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				translate: `${shakeX + whip}px ${shakeY}px`,
				filter: `blur(${blur}px)`,
				scale: String(1.04 + punch * 0.03),
			}}
		>
			<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 35%, #1a0a2e 0%, #05030c 70%)'}} />
			<Haze frame={frame} color="rgba(255,43,214,0.35)" opacity={0.9} seed="drop-m" top={300} bottom={1200} />
			<Haze frame={frame} color="rgba(0,229,255,0.3)" opacity={0.9} seed="drop-c" top={200} bottom={1100} />
			<Lasers
				frame={frame}
				x={60}
				y={380}
				count={9}
				colors={[CYAN]}
				center={30}
				spread={70}
				sweep={22}
				speed={0.16}
				length={1700}
				opacity={0.95}
			/>
			<Lasers
				frame={frame + 40}
				x={1020}
				y={380}
				count={9}
				colors={[MAGENTA]}
				center={150}
				spread={70}
				sweep={22}
				speed={0.16}
				length={1700}
				opacity={0.95}
			/>
			{/* Speaker walls shaking with the bass */}
			{[0, 1, 2].map((i) => (
				<Speaker
					key={`l${i}`}
					w={230}
					h={190}
					pulse={punch}
					glow={CYAN}
					style={{position: 'absolute', left: -20 + shakeX * 0.5, top: 600 + i * 194}}
				/>
			))}
			{[0, 1, 2].map((i) => (
				<Speaker
					key={`r${i}`}
					w={230}
					h={190}
					pulse={punch}
					glow={MAGENTA}
					style={{position: 'absolute', left: 870 - shakeX * 0.5, top: 600 + i * 194}}
				/>
			))}
			<Crowd
				frame={frame}
				seed="drop"
				rows={6}
				perRow={13}
				top={1080}
				bottom={1860}
				jump={70}
				rim={[CYAN, MAGENTA]}
			/>
			<Particles
				frame={frame}
				seed="confetti"
				count={90}
				kind="confetti"
				area={{x: 0, y: -200, w: 1080, h: 2100}}
				colors={[CYAN, MAGENTA, '#ffffff', '#ffe14d']}
				fallSpeed={9}
			/>
		</div>
	);
};

const FaceShot: React.FC<{readonly frame: number}> = ({frame}) => {
	const local = frame - CUT;
	const push = interpolate(local, [0, 54], [1.12, 1]);
	const smile = interpolate(local, [10, 44], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: Easing.inOut(Easing.cubic),
	});
	const flashC = 0.5 + 0.5 * Math.sin(frame * 0.5);
	const flashM = 0.5 + 0.5 * Math.cos(frame * 0.43);
	return (
		<div style={{position: 'absolute', inset: 0, scale: String(push)}}>
			<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 40%, #1b0b2c 0%, #020205 75%)'}} />
			<Lasers
				frame={frame}
				x={540}
				y={-60}
				count={7}
				colors={[CYAN, MAGENTA]}
				center={90}
				spread={120}
				sweep={18}
				speed={0.12}
				length={1400}
				opacity={0.45}
			/>
			<svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
				{/* Shoulders / hoodie */}
				<path
					d="M40 1920 Q60 1500 300 1440 L780 1440 Q1020 1500 1040 1920 Z"
					fill="#05060a"
					stroke={MAGENTA}
					strokeOpacity={0.4 + flashM * 0.5}
					strokeWidth={6}
				/>
				<circle cx={700} cy={1600} r={14} fill={CYAN} />
				{/* Neck + face */}
				<path d="M450 1300 L450 1460 L630 1460 L630 1300 Z" fill="#05060a" />
				<ellipse
					cx={540}
					cy={1060}
					rx={250}
					ry={310}
					fill="#07080d"
					stroke={CYAN}
					strokeOpacity={0.35 + flashC * 0.6}
					strokeWidth={7}
				/>
				{/* Colored light washing the face */}
				<ellipse cx={420} cy={1080} rx={180} ry={260} fill={CYAN} opacity={0.08 + flashC * 0.1} />
				<ellipse cx={660} cy={1080} rx={180} ry={260} fill={MAGENTA} opacity={0.08 + flashM * 0.1} />
				{/* Cap */}
				<path d="M286 940 Q290 700 540 690 Q790 700 794 940 Z" fill="#020203" />
				<path d="M240 930 Q540 860 840 930 L850 980 Q540 920 230 980 Z" fill="#020203" stroke="#1a1a22" strokeWidth={4} />
				{/* Eyes reflecting the lasers */}
				{[430, 650].map((cx, i) => (
					<g key={cx}>
						<ellipse cx={cx} cy={1070} rx={46} ry={26} fill="#0e0f16" />
						<circle cx={cx} cy={1070} r={18} fill="#1a1a26" />
						<circle cx={cx - 6} cy={1064} r={7} fill="#fff" opacity={0.9} />
						<path
							d={`M${cx - 16} ${1076} L${cx + 14} ${1062}`}
							stroke={i === 0 ? CYAN : MAGENTA}
							strokeWidth={4}
							opacity={0.6 + (i === 0 ? flashC : flashM) * 0.4}
						/>
					</g>
				))}
				{/* Slow smile */}
				<path
					d={`M460 ${1230} Q540 ${1230 + smile * 46} 620 ${1230}`}
					fill="none"
					stroke="#c9b8c4"
					strokeOpacity={0.75}
					strokeWidth={7}
					strokeLinecap="round"
				/>
			</svg>
		</div>
	);
};

const TheDropInner = () => {
	const frame = useCurrentFrame();
	const strobe = beatPhase(frame) < 0.14 ? 0.5 : 0;
	return (
		<>
			{frame < CUT ? <CrowdShot frame={frame} /> : <FaceShot frame={frame} />}
			<div style={{position: 'absolute', inset: 0, background: 'white', opacity: frame < CUT ? strobe : strobe * 0.3, mixBlendMode: 'screen'}} />
			{/* Flash on the cut */}
			<div
				style={{
					position: 'absolute',
					inset: 0,
					background: 'white',
					opacity: interpolate(frame, [0, 6, CUT, CUT + 8], [1, 0, 0.9, 0], {
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					}),
				}}
			/>
			<Vignette strength={0.7} />
			<TextScrim side="top" size={520} />
			<Interactive.Div
				name="The bass dropped"
				style={{
					position: 'absolute',
					left: 80,
					right: 80,
					top: 190,
					textAlign: 'center',
					fontFamily: 'Anton',
					fontSize: 150,
					lineHeight: 1.05,
					color: 'white',
					textShadow: '0 0 24px rgba(255,43,214,1), 0 0 70px rgba(255,43,214,0.7)',
					opacity: interpolate(frame, [2, 6, 86, 94], [0, 1, 1, 0], {
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					}),
					scale: interpolate(frame, [2, 14], [1.6, 1], {
						easing: Easing.out(Easing.back(2)),
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					}),
				}}
			>
				THE BASS DROPPED.
			</Interactive.Div>
		</>
	);
};

export const TheDrop = Interactive.create({
	Component: TheDropInner,
	layout: 'absolute-fill',
});
