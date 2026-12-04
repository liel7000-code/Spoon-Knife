import {Easing, Interactive, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {CYAN, Haze, Lasers, MAGENTA, Person, Speaker, TextScrim, Vignette} from '../parts';

const STACK = [0, 1, 2, 3];

const SpeakerStack: React.FC<{readonly frame: number; readonly x: number; readonly delay: number}> = ({
	frame,
	x,
	delay,
}) => {
	const {fps} = useVideoConfig();
	return (
		<>
			{STACK.map((i) => {
				const drop = spring({
					frame: frame - delay - i * 11,
					fps,
					config: {damping: 14, stiffness: 180},
				});
				return (
					<Speaker
						key={i}
						w={250}
						h={200}
						glow={frame > 95 ? CYAN : undefined}
						pulse={0}
						style={{
							position: 'absolute',
							left: x,
							top: 1180 - i * 204 - (1 - drop) * 500,
							opacity: Math.min(1, drop * 3),
						}}
					/>
				);
			})}
		</>
	);
};

const SettingUpInner = () => {
	const frame = useCurrentFrame();
	const orbitX = interpolate(frame, [0, 150], [-50, 50]);
	const orbitR = interpolate(frame, [0, 150], [-1.6, 1.6]);
	const lasersOn = interpolate(frame, [95, 98, 101, 104, 110], [0, 1, 0.2, 1, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	const cable = interpolate(frame, [50, 95], [1, 0], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: Easing.inOut(Easing.cubic),
	});
	const nod = Math.sin(Math.max(0, frame - 70) * 0.25) * (frame > 70 ? 6 : 0);
	const lielX = interpolate(frame, [0, 40, 60, 90], [330, 330, 300, 330], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	return (
		<>
			<div
				style={{
					position: 'absolute',
					inset: -80,
					translate: `${orbitX}px 0px`,
					rotate: `${orbitR}deg`,
					scale: '1.06',
				}}
			>
				<div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #05050a 0%, #0b0b16 60%, #040408 100%)'}} />
				{/* Truss */}
				<div
					style={{
						position: 'absolute',
						left: 0,
						right: 0,
						top: 560,
						height: 54,
						background:
							'repeating-linear-gradient(60deg, #2a2a33 0 6px, transparent 6px 40px), repeating-linear-gradient(-60deg, #2a2a33 0 6px, transparent 6px 40px)',
						borderTop: '8px solid #33333d',
						borderBottom: '8px solid #33333d',
					}}
				/>
				<Haze frame={frame} color="rgba(90,110,180,0.35)" opacity={0.7} seed="setup" top={500} bottom={1500} />
				{/* Stage */}
				<div
					style={{
						position: 'absolute',
						left: 180,
						right: 180,
						top: 1380,
						height: 140,
						background: 'linear-gradient(180deg, #1c1c25 0%, #0a0a10 100%)',
						clipPath: 'polygon(8% 0, 92% 0, 100% 100%, 0 100%)',
					}}
				/>
				{/* DJ booth */}
				<div
					style={{
						position: 'absolute',
						left: 440,
						top: 1260,
						width: 360,
						height: 130,
						background: 'linear-gradient(180deg, #181820, #0a0a0e)',
						borderTop: `4px solid ${frame > 95 ? MAGENTA : '#333'}`,
						boxShadow: frame > 95 ? `0 -10px 40px ${MAGENTA}66` : undefined,
					}}
				/>
				<SpeakerStack frame={frame} x={130} delay={4} />
				<SpeakerStack frame={frame} x={900} delay={10} />
				{/* Cables drawing in */}
				<svg width={1240} height={2080} style={{position: 'absolute', inset: 0}}>
					<path
						d="M620 1390 C560 1560 340 1560 260 1400"
						fill="none"
						stroke={CYAN}
						strokeWidth={6}
						pathLength={1}
						strokeDasharray="1 1"
						strokeDashoffset={cable}
						style={{filter: `drop-shadow(0 0 8px ${CYAN})`}}
					/>
					<path
						d="M660 1390 C740 1560 940 1560 1020 1400"
						fill="none"
						stroke={CYAN}
						strokeWidth={6}
						pathLength={1}
						strokeDasharray="1 1"
						strokeDashoffset={cable}
						style={{filter: `drop-shadow(0 0 8px ${CYAN})`}}
					/>
				</svg>
				<Lasers
					frame={frame}
					x={620}
					y={590}
					count={8}
					colors={[CYAN, MAGENTA]}
					center={90}
					spread={110}
					sweep={10}
					speed={0.06}
					length={1500}
					opacity={lasersOn}
					thickness={4}
				/>
				{/* Li El, working */}
				<Person
					height={560}
					pose={frame < 60 ? 'carry' : 'idle'}
					variant="liel"
					rim={CYAN}
					style={{position: 'absolute', left: lielX, top: 1180}}
				/>
				{/* The organizer, arms crossed, nodding */}
				<Person
					height={600}
					pose="crossed"
					variant="organizer"
					rim={MAGENTA}
					headTilt={nod}
					style={{position: 'absolute', left: 760, top: 1170}}
				/>
			</div>
			<Vignette strength={0.85} />
			<TextScrim side="top" size={560} />
			<Interactive.Div
				name="A customer rented the speakers"
				style={{
					position: 'absolute',
					left: 80,
					right: 80,
					top: 170,
					textAlign: 'center',
					fontFamily: 'Anton',
					fontSize: 92,
					lineHeight: 1.12,
					color: 'white',
					textShadow: '0 0 18px rgba(0,229,255,0.9), 0 0 48px rgba(0,229,255,0.5)',
					opacity: interpolate(frame, [8, 22, 136, 148], [0, 1, 1, 0], {
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					}),
					translate: interpolate(frame, [8, 30], ['0px -30px', '0px 0px'], {
						easing: Easing.out(Easing.cubic),
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					}),
				}}
			>
				A customer rented the speakers for his rave.
			</Interactive.Div>
		</>
	);
};

export const SettingUp = Interactive.create({
	Component: SettingUpInner,
	layout: 'absolute-fill',
});
