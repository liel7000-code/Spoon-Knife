import {Track, useVideoConfig} from 'remotion';
import './fonts';
import {Delivery} from './scenes/Delivery';
import {SettingUp} from './scenes/SettingUp';
import {Shop} from './scenes/Shop';
import {TheDrop} from './scenes/TheDrop';
import {TheOffer} from './scenes/TheOffer';
import {TheProducer} from './scenes/TheProducer';

export const LiElVideo = () => {
	const {fps} = useVideoConfig();
	return (
		<Track name="Shots">
			<Shop name="Shot 1 - The shop" durationInFrames={5 * fps} style={{backgroundColor: '#000000'}} />
			<Delivery name="Shot 2 - The delivery" from={5 * fps} durationInFrames={5 * fps} style={{backgroundColor: '#000000'}} />
			<SettingUp name="Shot 3 - Setting up" from={10 * fps} durationInFrames={5 * fps} style={{backgroundColor: '#000000'}} />
			<TheDrop name="Shot 4 - The drop" from={15 * fps} durationInFrames={5 * fps} style={{backgroundColor: '#000000'}} />
			<TheOffer name="Shot 5 - The offer" from={20 * fps} durationInFrames={5 * fps} style={{backgroundColor: '#000000'}} />
			<TheProducer name="Shot 6 - The producer" from={25 * fps} durationInFrames={5 * fps} style={{backgroundColor: '#000000'}} />
		</Track>
	);
};
