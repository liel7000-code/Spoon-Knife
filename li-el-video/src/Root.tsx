import {Composition, Folder} from 'remotion';
import './fonts';
import {LiElVideo} from './LiElVideo';
import {Delivery} from './scenes/Delivery';
import {SettingUp} from './scenes/SettingUp';
import {Shop} from './scenes/Shop';
import {TheDrop} from './scenes/TheDrop';
import {TheOffer} from './scenes/TheOffer';
import {TheProducer} from './scenes/TheProducer';

export const RemotionRoot: React.FC = () => {
	return (
		<>
			<Composition
				id="LiEl-TheNightThatChangedHisLife"
				component={LiElVideo}
				durationInFrames={900}
				fps={30}
				width={1080}
				height={1920}
			/>
			<Folder name="Shots">
				<Composition id="Shot1-Shop" component={Shop} durationInFrames={150} fps={30} width={1080} height={1920} />
				<Composition id="Shot2-Delivery" component={Delivery} durationInFrames={150} fps={30} width={1080} height={1920} />
				<Composition id="Shot3-SettingUp" component={SettingUp} durationInFrames={150} fps={30} width={1080} height={1920} />
				<Composition id="Shot4-TheDrop" component={TheDrop} durationInFrames={150} fps={30} width={1080} height={1920} />
				<Composition id="Shot5-TheOffer" component={TheOffer} durationInFrames={150} fps={30} width={1080} height={1920} />
				<Composition id="Shot6-TheProducer" component={TheProducer} durationInFrames={150} fps={30} width={1080} height={1920} />
			</Folder>
		</>
	);
};
