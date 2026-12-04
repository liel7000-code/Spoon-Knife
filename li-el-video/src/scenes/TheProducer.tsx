import {Easing, Interactive, interpolate, useCurrentFrame} from 'remotion';
import {beatPunch, Crowd, CYAN, Haze, Lasers, MAGENTA, Person, Speaker, Vignette} from '../parts';

const TheProducerInner = () => {
	const frame = useCurrentFrame();
	// Camera rises and pulls back to reveal the crowd.
	const pull = interpolate(frame, [0, 150], [1.45, 1], {easing: Easing.inOut(Easing.cubic)});
	const rise = interpolate(frame, [0, 150], [-260, 0], {easing: Easing.inOut(Easing.cubic)});
	const punch = beatPunch(frame);
	const lasers = interpolate(frame, [10, 30], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

	return (
		<>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					scale: String(pull),
					translate: `0px ${rise}px`,
					transformOrigin: '50% 100%',
				}}
			>
				{/* Dark sky area at the top for the title */}
				<div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #000000 0%, #05030c 30%, #1a0a2e 55%, #0a0614 100%)'}} />
				{/* Glow at the back of the venue */}
				<div
					style={{
						position: 'absolute',
						left: -200,
						right: -200,
						top: 640,
						height: 500,
						background: `radial-gradient(ellipse at 50% 60%, ${MAGENTA}55 0%, ${CYAN}22 40%, transparent 70%)`,
						filter: 'blur(20px)',
					}}
				/>
				<Lasers
					frame={frame}
					x={540}
					y={1300}
					count={14}
					colors={[CYAN, MAGENTA]}
					center={-90}
					spread={150}
					sweep={8}
					speed={0.05}
					length={1600}
					opacity={lasers * 0.9}
				/>
				<Crowd
					frame={frame}
					seed="final"
					rows={9}
					perRow={20}
					top={820}
					bottom={1420}
					jump={46}
					rim={[CYAN, MAGENTA, '#ffffff']}
					phones
				/>
				{/* Giant speaker walls on both sides */}
				{[0, 1, 2, 3].map((i) => (
					<Speaker
						key={`l${i}`}
						w={210}
						h={180}
						pulse={punch}
						glow={CYAN}
						style={{position: 'absolute', left: 0, top: 760 + i * 184}}
					/>
				))}
				{[0, 1, 2, 3].map((i) => (
					<Speaker
						key={`r${i}`}
						w={210}
						h={180}
						pulse={punch}
						glow={MAGENTA}
						style={{position: 'absolute', left: 870, top: 760 + i * 184}}
					/>
				))}
				{/* Stage edge */}
				<div
					style={{
						position: 'absolute',
						left: 0,
						right: 0,
						top: 1480,
						bottom: 0,
						background: 'linear-gradient(180deg, #14141c 0%, #050508 40%)',
						borderTop: `5px solid ${CYAN}`,
						boxShadow: `0 -10px 50px ${CYAN}88`,
					}}
				/>
				<Haze frame={frame * 2} color="rgba(220,220,255,0.4)" opacity={0.75} seed="smoke" top={1350} bottom={1900} />
				{/* Li El, seen from behind */}
				<Person
					height={980}
					pose="idle"
					variant="liel"
					back
					rim={CYAN}
					rimWidth={5}
					style={{position: 'absolute', left: 352, top: 1150}}
				/>
			</div>
			<Vignette strength={0.6} />
			{/* Flash on the final hit */}
			<div
				style={{
					position: 'absolute',
					inset: 0,
					background: 'white',
					opacity: interpolate(frame, [40, 42, 54], [0, 0.85, 0], {
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					}),
				}}
			/>
			<Interactive.Div
				name="Li El title"
				style={{
					position: 'absolute',
					left: 80,
					right: 80,
					top: 170,
					textAlign: 'center',
					fontFamily: 'Anton',
					fontSize: 230,
					lineHeight: 1,
					color: 'white',
					textShadow: '0 0 26px rgba(0,229,255,1), 0 0 80px rgba(0,229,255,0.6)',
					opacity: interpolate(frame, [42, 50], [0, 1], {
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					}),
					scale: interpolate(frame, [42, 60], [1.25, 1], {
						easing: Easing.out(Easing.cubic),
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					}),
				}}
			>
				LI EL
			</Interactive.Div>
			<Interactive.Div
				name="Rave producer subtitle"
				style={{
					position: 'absolute',
					left: 80,
					right: 80,
					top: 420,
					textAlign: 'center',
					fontFamily: 'Anton',
					fontSize: 88,
					letterSpacing: 14,
					color: 'white',
					textShadow: '0 0 20px rgba(255,43,214,1), 0 0 56px rgba(255,43,214,0.6)',
					opacity: interpolate(frame, [52, 62], [0, 1], {
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					}),
				}}
			>
				RAVE PRODUCER
			</Interactive.Div>
			<Interactive.Div
				name="The story starts now"
				style={{
					position: 'absolute',
					left: 80,
					right: 80,
					top: 560,
					textAlign: 'center',
					fontFamily: 'Inter',
					fontWeight: 500,
					fontSize: 50,
					letterSpacing: 4,
					color: '#e8f8ff',
					opacity: interpolate(frame, [96, 110], [0, 1], {
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					}),
				}}
			>
				The story starts now.
			</Interactive.Div>
		</>
	);
};

export const TheProducer = Interactive.create({
	Component: TheProducerInner,
	layout: 'absolute-fill',
});
