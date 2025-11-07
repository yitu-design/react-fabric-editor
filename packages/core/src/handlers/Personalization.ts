import Base from './Base';
import { HandlersOptions } from '../interface';
// import { FabricObject } from 'fabric';

class Personalization extends Base {
  constructor(props: HandlersOptions) {
    super(props);
    this.init();
  }

  init() {
    // console.log('init personalization');
    // FabricObject.ownDefaults.borderColor = 'blue';
    // FabricObject.ownDefaults.cornerColor = 'white';
    // FabricObject.ownDefaults.cornerStrokeColor = 'blue';
    // FabricObject.ownDefaults.borderOpacityWhenMoving = 1;
    // FabricObject.ownDefaults.borderScaleFactor = 1;
    // FabricObject.ownDefaults.cornerSize = 13;
    // FabricObject.ownDefaults.cornerStyle = 'circle';
    // FabricObject.ownDefaults.centeredScaling = false;
    // FabricObject.ownDefaults.centeredRotation = true;
    // FabricObject.ownDefaults.transparentCorners = false;
    this.canvas.selectionColor = 'rgba(55, 130, 247, 0.15)';
    this.canvas.selectionBorderColor = '#3782F7';
    this.canvas.selectionLineWidth = 1.5;
  }
}

export default Personalization;
