import {Easing, Interactive, interpolate, random, useCurrentFrame} from 'remotion';
import {CYAN, Haze, MAGENTA, Person, TextScrim, Vignette} from '../parts';

const FloorConfetti = () => (
	<svg width={1080} height={520} style={{position: 'absolute', left: 0, top: 1400}}>
		{new Array(160).fill(true).map((_, i) => {
			const t = random(`fc-y-${i}`);
			const colors = [CYAN, MAGENTA, '#ffffff', '#ffe14d'];
			return (
				<rect
					key={i}
					x={random(`fc-x-${i}`) * 1080}
					y={t * 520}
					width={8 + t * 14}
					height={4 + t * 6}
					fill={colors[i % colors.length]}
					opacity={0.35 + t * 0.4}
					transform={`rotate(${random(`fc-r-${i}`) * 180} ${random(`fc-x-${i}`) * 1080} ${t * 520})`}
				/>
			);
		})}
	</svg>
);

const TheOfferInner = () => {
	const frame = useCurrentFrame();
	const push = interpolate(frame, [0, 150], [1, 1.1]);
	const orgX = interpolate(frame, [0, 40, 84, 92], [1180, 330, 330, 380], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: Easing.out(Easing.cubic),
	});
	const orgPose = frame < 40 ? 'idle' : frame < 84 ? 'reach' : 'shake';
	const lielPose = frame < 70 ? 'coil' : frame < 84 ? 'idle' : 'shake';
	const lielLookUp = interpolate(frame, [0, 50, 64], [14, 14, 0], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	const shakeBob = frame > 90 ? Math.sin(frame * 0.6) * 6 : 0;

	return (
		<>
			<div style={{position: 'absolute', inset: 0, scale: String(push), transformOrigin: '50% 55%'}}>
				{/* Early morning blue light */}
				<div
					style={{
						position: 'absolute',
						inset: 0,
						background: 'linear-gradient(180deg, #0a1430 0%, #1e3866 45%, #0c1428 75%, #05070f 100%)',
					}}
				/>
				{/* Cool window beams */}
				{[120, 520, 880].map((x) => (
					<div
						key={x}
						style={{
							position: 'absolute',
							left: x - 140,
							top: 0,
							width: 280,
							height: 1500,
							clipPath: 'polygon(30% 0, 70% 0, 100% 100%, 0 100%)',
							background: 'linear-gradient(180deg, rgba(170,200,255,0.35), rgba(170,200,255,0))',
							filter: 'blur(10px)',
							mixBlendMode: 'screen',
						}}
					/>
				))}
				{/* Floor */}
				<div style={{position: 'absolute', left: 0, right: 0, top: 1400, bottom: 0, background: 'linear-gradient(180deg, #121a30 0%, #04060c 100%)'}} />
				<FloorConfetti />
				<Haze frame={frame} color="rgba(150,180,255,0.35)" opacity={0.7} seed="dawn" top={700} bottom={1500} />
				{/* Neon backlights */}
				<div style={{position: 'absolute', left: -120, top: 600, width: 700, height: 900, borderRadius: '50%', background: `radial-gradient(ellipse, ${CYAN}66 0%, transparent 65%)`, filter: 'blur(20px)'}} />
				<div style={{position: 'absolute', left: 520, top: 600, width: 700, height: 900, borderRadius: '50%', background: `radial-gradient(ellipse, ${MAGENTA}66 0%, transparent 65%)`, filter: 'blur(20px)'}} />
				{/* Li El */}
				<Person
					height={1180}
					pose={lielPose}
					variant="liel"
					rim={CYAN}
					rimWidth={4}
					headTilt={lielLookUp}
					style={{position: 'absolute', left: 60, top: 760 + shakeBob}}
				/>
				{/* Cable coil while packing up */}
				{frame < 70 ? (
					<div
						style={{
							position: 'absolute',
							left: 180,
							top: 1180,
							width: 170,
							height: 170,
							borderRadius: '50%',
							border: '16px solid #15151c',
							boxShadow: `0 0 0 3px ${CYAN}88, inset 0 0 0 3px ${CYAN}88`,
						}}
					/>
				) : null}
				{/* The organizer, facing Li El */}
				<Person
					height={1220}
					pose={orgPose}
					variant="organizer"
					rim={MAGENTA}
					rimWidth={4}
					flip
					style={{position: 'absolute', left: orgX, top: 730 + shakeBob}}
				/>
			</div>
			<Vignette strength={0.75} />
			<TextScrim side="top" size={560} />
			<TextScrim side="bottom" size={380} />
			<Interactive.Div
				name="Something about Li El"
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
					opacity: interpolate(frame, [4, 18, 138, 148], [0, 1, 1, 0], {
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					}),
				}}
			>
				Something about Li El made him trust him.
			</Interactive.Div>
			<Interactive.Div
				name="Organizer line 1"
				style={{
					position: 'absolute',
					left: 80,
					right: 80,
					bottom: 150,
					textAlign: 'center',
					fontFamily: 'Inter',
					fontWeight: 500,
					fontStyle: 'italic',
					fontSize: 46,
					color: '#ffe3f8',
					padding: '18px 24px',
					borderRadius: 18,
					background: 'rgba(0,0,0,0.6)',
					opacity: interpolate(frame, [38, 44, 74, 80], [0, 1, 1, 0], {
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					}),
				}}
			>
				"I've been looking for a partner for a long time."
			</Interactive.Div>
			<Interactive.Div
				name="Organizer line 2"
				style={{
					position: 'absolute',
					left: 80,
					right: 80,
					bottom: 150,
					textAlign: 'center',
					fontFamily: 'Inter',
					fontWeight: 500,
					fontStyle: 'italic',
					fontSize: 46,
					color: '#ffe3f8',
					padding: '18px 24px',
					borderRadius: 18,
					background: 'rgba(0,0,0,0.6)',
					opacity: interpolate(frame, [82, 88, 108, 113], [0, 1, 1, 0], {
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					}),
				}}
			>
				"Want to produce raves with me?"
			</Interactive.Div>
			<Interactive.Div
				name="Li El answer"
				style={{
					position: 'absolute',
					left: 80,
					right: 80,
					bottom: 150,
					textAlign: 'center',
					fontFamily: 'Inter',
					fontWeight: 700,
					fontStyle: 'italic',
					fontSize: 56,
					color: '#e0fcff',
					padding: '18px 24px',
					borderRadius: 18,
					background: 'rgba(0,0,0,0.6)',
					opacity: interpolate(frame, [116, 122, 144, 150], [0, 1, 1, 0], {
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					}),
				}}
			>
				"Let's do it."
			</Interactive.Div>
		</>
	);
};

export const TheOffer = Interactive.create({
	Component: TheOfferInner,
	layout: 'absolute-fill',
});
