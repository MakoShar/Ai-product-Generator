
import { ASPECT_RATIOS, LIGHTING_STYLES, CAMERA_PERSPECTIVES } from './constants';

export interface ImageFile {
  id: string;
  base64: string;
  file: File;
  mimeType: string;
}

export type AspectRatio = typeof ASPECT_RATIOS[number];
export type LightingStyle = typeof LIGHTING_STYLES[number];
export type CameraPerspective = typeof CAMERA_PERSPECTIVES[number];
