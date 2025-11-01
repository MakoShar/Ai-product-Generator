
import React from 'react';
import { AspectRatio, LightingStyle, CameraPerspective } from '../types';
import { ASPECT_RATIOS, LIGHTING_STYLES, CAMERA_PERSPECTIVES } from '../constants';

interface ControlPanelProps {
    aspectRatio: AspectRatio;
    setAspectRatio: (value: AspectRatio) => void;
    lightingStyle: LightingStyle;
    setLightingStyle: (value: LightingStyle) => void;
    cameraPerspective: CameraPerspective;
    setCameraPerspective: (value: CameraPerspective) => void;
}

const SelectControl = <T extends string>({ label, value, onChange, options }: {
    label: string;
    value: T;
    onChange: (value: T) => void;
    options: readonly T[];
}) => (
    <div>
        <label htmlFor={label} className="block text-sm font-medium text-brand-text-muted mb-1">
            {label}
        </label>
        <select
            id={label}
            value={value}
            onChange={(e) => onChange(e.target.value as T)}
            className="w-full p-2 bg-brand-secondary rounded-md border border-gray-600 focus:outline-none focus:ring-2 focus:ring-brand-primary"
        >
            {options.map(option => (
                <option key={option} value={option}>{option}</option>
            ))}
        </select>
    </div>
);


export const ControlPanel: React.FC<ControlPanelProps> = ({
    aspectRatio, setAspectRatio,
    lightingStyle, setLightingStyle,
    cameraPerspective, setCameraPerspective
}) => {
    return (
        <div className="space-y-4">
             <h3 className="text-lg font-semibold">Styling Options</h3>
            <SelectControl
                label="Aspect Ratio"
                value={aspectRatio}
                onChange={setAspectRatio}
                options={ASPECT_RATIOS}
            />
            <SelectControl
                label="Lighting Style"
                value={lightingStyle}
                onChange={setLightingStyle}
                options={LIGHTING_STYLES}
            />
            <SelectControl
                label="Camera Perspective"
                value={cameraPerspective}
                onChange={setCameraPerspective}
                options={CAMERA_PERSPECTIVES}
            />
        </div>
    );
};
