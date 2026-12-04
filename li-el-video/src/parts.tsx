import React from 'react';
import {random} from 'remotion';

// 128 BPM at 30 fps.
export const BEAT = (30 * 60) / 128;

export const CYAN = '#00e5ff';
export const MAGENTA = '#ff2bd6';

/** 0 at the start of each beat, rising to 1 just before the next. */
export const beatPhase = (frame: number) => (frame % BEAT) / BEAT;

/** Short punch on every beat, 1 on the hit decaying to 0. */
export const beatPunch = (frame: number) => Math.pow(1 - beatPhase(frame), 4);

/* ------------------------------------------------------------------ */
/* Characters                                                          */
/* ------------------------------------------------------------------ */

export type Pose =
	| 'idle'
	| 'carry'
	| 'wipe'
	| 'crossed'
	| 'armsUp'
	| 'shake'
	| 'reach'
	| 'coil';

type PersonProps = {
	readonly height: number;
	readonly pose: Pose;
	readonly variant: 'liel' | 'organizer';
	/** Neon edge light color. */
	readonly rim: string;
	readonly rimWidth?: number;
	readonly fill?: string;
	readonly back?: boolean;
	readonly headTilt?: number;
	readonly flip?: boolean;
	readonly style?: React.CSSProperties;
};

const armPaths: Record<Pose, [string, string]> = {
	idle: ['M56 138 Q44 210 40 290', 'M144 138 Q156 210 160 290'],
	carry: ['M56 138 Q50 200 74 236', 'M144 138 Q150 200 126 236'],
	wipe: ['M56 138 Q44 210 40 290', 'M144 138 Q178 118 122 66'],
	crossed: ['M56 140 Q60 210 140 206', 'M144 140 Q140 196 62 196'],
	armsUp: ['M56 136 Q36 70 30 6', 'M144 136 Q164 70 170 6'],
	shake: ['M56 138 Q44 210 40 290', 'M144 138 Q176 196 222 210'],
	reach: ['M56 138 Q44 210 40 290', 'M144 138 Q196 120 262 132'],
	coil: ['M56 138 Q52 200 82 232', 'M144 138 Q150 200 118 232'],
};

/** Stylized character silhouette with a neon rim light. viewBox is 200 x 520. */
export const Person: React.FC<PersonProps> = ({
	height,
	pose,
	variant,
	rim,
	rimWidth = 4,
	fill = '#07070b',
	back = false,
	headTilt = 0,
	flip = false,
	style,
}) => {
	const width = (height * 200) / 520;
	const [left, right] = armPaths[pose];
	const isLiel = variant === 'liel';
	const sleeve = isLiel ? 24 : 26;
	return (
		<svg
			width={width}
			height={height}
			viewBox="-80 -20 360 540"
			style={{overflow: 'visible', scale: flip ? '-1 1' : undefined, ...style}}
		>
			<defs>
				<filter id={`glow-${rim.replace('#', '')}`} x="-50%" y="-50%" width="200%" height="200%">
					<feGaussianBlur stdDeviation="5" result="b" />
					<feMerge>
						<feMergeNode in="b" />
						<feMergeNode in="SourceGraphic" />
					</feMerge>
				</filter>
			</defs>
			<g
				stroke={rim}
				strokeWidth={rimWidth}
				strokeLinejoin="round"
				filter={`url(#glow-${rim.replace('#', '')})`}
			>
				{/* Legs */}
				<path
					d="M54 296 L146 296 L140 494 L108 494 L100 332 L92 494 L60 494 Z"
					fill={isLiel ? '#0e1220' : '#0b0b0f'}
				/>
				{/* Sneakers */}
				<ellipse cx="74" cy="500" rx="24" ry="10" fill={isLiel ? '#e8eef5' : '#111'} />
				<ellipse cx="126" cy="500" rx="24" ry="10" fill={isLiel ? '#e8eef5' : '#111'} />
				{/* Arms behind torso when crossed are drawn after; others first */}
				{pose !== 'crossed' ? (
					<>
						<path d={left} fill="none" strokeWidth={sleeve + rimWidth * 2} strokeLinecap="round" />
						<path d={right} fill="none" strokeWidth={sleeve + rimWidth * 2} strokeLinecap="round" />
					</>
				) : null}
				{/* Torso: hoodie / bomber jacket */}
				<path
					d={
						isLiel
							? 'M50 132 Q58 110 100 110 Q142 110 150 132 L158 304 L42 304 Z'
							: 'M46 130 Q56 108 100 108 Q144 108 154 130 L156 300 L44 300 Z'
					}
					fill={fill}
				/>
				{pose === 'crossed' ? (
					<>
						<path d={left} fill="none" strokeWidth={sleeve + rimWidth * 2} strokeLinecap="round" />
						<path d={right} fill="none" strokeWidth={sleeve + rimWidth * 2} strokeLinecap="round" />
					</>
				) : null}
				{/* Head group */}
				<g style={{rotate: `${headTilt}deg`, transformOrigin: '100px 104px'}}>
					<rect x="90" y="92" width="20" height="24" fill={fill} />
					<circle cx="100" cy="70" r="34" fill={fill} />
					{isLiel ? (
						<>
							{/* Cap crown */}
							<path d="M64 68 Q64 30 100 30 Q136 30 136 68 Z" fill="#050507" />
							{back ? (
								<path d="M84 60 L116 60" stroke="#222" strokeWidth={4} />
							) : (
								<path d="M56 64 Q100 54 148 64 L150 72 Q100 64 54 72 Z" fill="#050507" />
							)}
						</>
					) : (
						<>
							{/* Short hair + beard */}
							<path d="M66 60 Q70 34 100 34 Q130 34 134 60 Q120 48 100 48 Q80 48 66 60 Z" fill="#050507" />
							{back ? null : (
								<path d="M72 78 Q76 106 100 108 Q124 106 128 78 Q118 96 100 96 Q82 96 72 78 Z" fill="#050507" />
							)}
						</>
					)}
				</g>
			</g>
			{/* Details without the rim glow */}
			{isLiel && !back ? <circle cx="122" cy="150" r="6" fill={CYAN} /> : null}
			{!isLiel && !back ? (
				<path d="M76 120 Q100 156 124 120" fill="none" stroke="#c9ccd4" strokeWidth={3} />
			) : null}
			{!isLiel ? (
				<circle
					cx={pose === 'crossed' ? 140 : 40}
					cy={pose === 'crossed' ? 206 : 286}
					r={7}
					fill={MAGENTA}
					style={{filter: `drop-shadow(0 0 8px ${MAGENTA})`}}
				/>
			) : null}
		</svg>
	);
};

/* ------------------------------------------------------------------ */
/* Speaker                                                             */
/* ------------------------------------------------------------------ */

export const Speaker: React.FC<{
	readonly w: number;
	readonly h: number;
	readonly pulse?: number;
	readonly glow?: string;
	readonly style?: React.CSSProperties;
}> = ({w, h, pulse = 0, glow, style}) => {
	const woofer = Math.min(w * 0.74, h * 0.56);
	const tweeter = woofer * 0.38;
	return (
		<div
			style={{
				width: w,
				height: h,
				background: 'linear-gradient(180deg, #1d1d23 0%, #0b0b0e 100%)',
				border: '2px solid #2c2c34',
				borderRadius: w * 0.05,
				boxShadow: glow
					? `0 0 ${18 + pulse * 30}px ${glow}55, inset 0 0 18px #000`
					: 'inset 0 0 18px #000, 0 8px 20px rgba(0,0,0,0.6)',
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				justifyContent: 'space-evenly',
				...style,
			}}
		>
			<div
				style={{
					width: tweeter,
					height: tweeter,
					borderRadius: '50%',
					background:
						'radial-gradient(circle, #555 0 14%, #121214 18% 62%, #2e2e33 66% 72%, #070708 76%)',
				}}
			/>
			<div
				style={{
					width: woofer,
					height: woofer,
					borderRadius: '50%',
					scale: String(1 + pulse * 0.08),
					background:
						'radial-gradient(circle, #3a3a40 0 12%, #141416 16% 58%, #2a2a30 62% 68%, #060607 72%)',
					boxShadow: glow ? `0 0 ${pulse * 26}px ${glow}` : undefined,
				}}
			/>
		</div>
	);
};

/* ------------------------------------------------------------------ */
/* Lights & atmosphere                                                 */
/* ------------------------------------------------------------------ */

export const Lasers: React.FC<{
	readonly frame: number;
	readonly x: number;
	readonly y: number;
	readonly count: number;
	readonly colors: string[];
	/** Center angle in degrees (0 = right, 90 = down, -90 = up). */
	readonly center: number;
	readonly spread: number;
	readonly sweep: number;
	readonly speed: number;
	readonly length: number;
	readonly opacity: number;
	readonly thickness?: number;
}> = ({frame, x, y, count, colors, center, spread, sweep, speed, length, opacity, thickness = 5}) => {
	return (
		<div style={{position: 'absolute', left: x, top: y, opacity, mixBlendMode: 'screen'}}>
			{new Array(count).fill(true).map((_, i) => {
				const t = count === 1 ? 0.5 : i / (count - 1);
				const angle =
					center + (t - 0.5) * spread + Math.sin(frame * speed + i * 0.7) * sweep;
				const color = colors[i % colors.length];
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: 0,
							top: -thickness / 2,
							width: length,
							height: thickness,
							transformOrigin: '0 50%',
							rotate: `${angle}deg`,
							borderRadius: thickness,
							background: `linear-gradient(90deg, #ffffff 0%, ${color} 6%, ${color}cc 45%, ${color}00 100%)`,
							boxShadow: `0 0 14px ${color}, 0 0 34px ${color}`,
						}}
					/>
				);
			})}
		</div>
	);
};

export const Haze: React.FC<{
	readonly frame: number;
	readonly color: string;
	readonly opacity: number;
	readonly seed: string;
	readonly top?: number;
	readonly bottom?: number;
}> = ({frame, color, opacity, seed, top = 0, bottom = 1920}) => {
	return (
		<div style={{position: 'absolute', inset: 0, opacity, pointerEvents: 'none'}}>
			{new Array(7).fill(true).map((_, i) => {
				const size = 700 + random(`${seed}-s-${i}`) * 700;
				const baseX = random(`${seed}-x-${i}`) * 1080 - size / 2;
				const baseY = top + random(`${seed}-y-${i}`) * (bottom - top) - size / 2;
				const drift = Math.sin(frame * 0.012 + i) * 90;
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: baseX + drift,
							top: baseY,
							width: size,
							height: size * 0.6,
							borderRadius: '50%',
							background: `radial-gradient(ellipse, ${color} 0%, transparent 68%)`,
							filter: 'blur(30px)',
						}}
					/>
				);
			})}
		</div>
	);
};

export const Particles: React.FC<{
	readonly frame: number;
	readonly seed: string;
	readonly count: number;
	readonly kind: 'dust' | 'confetti';
	readonly area: {x: number; y: number; w: number; h: number};
	readonly colors: string[];
	readonly fallSpeed?: number;
}> = ({frame, seed, count, kind, area, colors, fallSpeed = 6}) => {
	return (
		<div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
			{new Array(count).fill(true).map((_, i) => {
				const r1 = random(`${seed}-a-${i}`);
				const r2 = random(`${seed}-b-${i}`);
				const r3 = random(`${seed}-c-${i}`);
				const color = colors[Math.floor(r3 * colors.length)];
				if (kind === 'dust') {
					const x = area.x + r1 * area.w + Math.sin(frame * 0.03 + i) * 14;
					const y = area.y + ((r2 * area.h + frame * (0.4 + r3 * 0.6)) % area.h);
					const size = 2 + r3 * 5;
					const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(frame * 0.05 + i * 1.7));
					return (
						<div
							key={i}
							style={{
								position: 'absolute',
								left: x,
								top: y,
								width: size,
								height: size,
								borderRadius: '50%',
								background: color,
								opacity: twinkle,
								boxShadow: `0 0 ${size * 2}px ${color}`,
							}}
						/>
					);
				}
				const speed = fallSpeed * (0.6 + r3 * 0.8);
				const y = area.y + ((r2 * area.h + frame * speed) % area.h);
				const x = area.x + r1 * area.w + Math.sin(frame * 0.08 + i) * 30;
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: x,
							top: y,
							width: 14,
							height: 24,
							background: color,
							rotate: `${frame * (4 + r3 * 8) + i * 40}deg`,
							scale: `1 ${Math.cos(frame * 0.2 + i)}`,
							opacity: 0.9,
						}}
					/>
				);
			})}
		</div>
	);
};

/** Rave crowd seen from behind: heads, shoulders and raised arms jumping on the beat. */
export const Crowd: React.FC<{
	readonly frame: number;
	readonly seed: string;
	readonly rows: number;
	readonly perRow: number;
	readonly top: number;
	readonly bottom: number;
	readonly jump: number;
	readonly rim: string[];
	readonly phones?: boolean;
}> = ({frame, seed, rows, perRow, top, bottom, jump, rim, phones = false}) => {
	const people: React.ReactNode[] = [];
	for (let r = 0; r < rows; r++) {
		const t = rows === 1 ? 1 : r / (rows - 1); // 0 = far, 1 = near
		const scale = 0.35 + t * 0.85;
		const y = top + t * (bottom - top);
		const count = Math.round(perRow * (1.6 - t * 0.7));
		for (let i = 0; i < count; i++) {
			const jitter = random(`${seed}-${r}-${i}`);
			const x = ((i + jitter * 0.8) / count) * 1180 - 50;
			const phase = random(`${seed}-p-${r}-${i}`);
			const up = Math.abs(Math.sin(Math.PI * (frame / BEAT + phase * 0.3)));
			const dy = -up * jump * scale;
			const armsUp = random(`${seed}-arms-${r}-${i}`) > 0.35;
			const shade = Math.round(4 + (1 - t) * 30);
			const fill = `rgb(${shade},${shade},${shade + 8})`;
			const color = rim[Math.floor(random(`${seed}-c-${r}-${i}`) * rim.length)];
			const s = 60 * scale;
			people.push(
				<g key={`${r}-${i}`} transform={`translate(${x} ${y + dy}) scale(${s / 60})`}>
					{armsUp ? (
						<path
							d="M-26 -30 L-44 -108 M26 -30 L44 -108"
							stroke={fill}
							strokeWidth={13}
							strokeLinecap="round"
						/>
					) : null}
					<path d="M-40 40 Q-40 -26 0 -28 Q40 -26 40 40 Z" fill={fill} />
					<circle cx={0} cy={-52} r={22} fill={fill} stroke={color} strokeOpacity={0.55} strokeWidth={2.5} />
					{phones && armsUp && random(`${seed}-ph-${r}-${i}`) > 0.6 ? (
						<circle cx={44} cy={-116} r={6} fill="#fff" opacity={0.9} />
					) : null}
				</g>,
			);
		}
	}
	return (
		<svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
			{people}
		</svg>
	);
};

export const Vignette: React.FC<{readonly strength?: number}> = ({strength = 0.75}) => (
	<div
		style={{
			position: 'absolute',
			inset: 0,
			pointerEvents: 'none',
			background: `radial-gradient(ellipse 80% 65% at 50% 50%, transparent 45%, rgba(0,0,0,${strength}) 100%)`,
		}}
	/>
);

/** Darkens the top or bottom so text stays readable. */
export const TextScrim: React.FC<{readonly side: 'top' | 'bottom'; readonly size?: number}> = ({
	side,
	size = 620,
}) => (
	<div
		style={{
			position: 'absolute',
			left: 0,
			right: 0,
			[side]: 0,
			height: size,
			pointerEvents: 'none',
			background: `linear-gradient(${side === 'top' ? '180deg' : '0deg'}, rgba(0,0,0,0.8) 0%, transparent 100%)`,
		}}
	/>
);
