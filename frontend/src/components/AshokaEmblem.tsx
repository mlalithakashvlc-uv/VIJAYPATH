import React from 'react';
import upscLogoImg from '../assets/upsc-watermark.png';

interface AshokaEmblemProps {
  className?: string;
  showMotto?: boolean;
  variant?: 'gold' | 'watermark' | 'light';
}

/**
 * Official UPSC Indian Civil Service seal logo used across headers,
 * login portals, scorecards, and background watermarks.
 */
export const AshokaEmblem: React.FC<AshokaEmblemProps> = ({
  className = 'w-12 h-12',
  variant = 'gold',
}) => {
  return (
    <img
      src={upscLogoImg}
      alt={variant === 'watermark' ? '' : 'UPSC Indian Civil Service Logo'}
      draggable={false}
      className={`object-contain select-none ${
        variant === 'watermark' ? 'pointer-events-none' : ''
      } ${className}`}
    />
  );
};

/**
 * Full-viewport fixed royal watermark displaying the UPSC Indian Civil Service emblem
 * centered behind all examination, administrative, and analytical views.
 */
export const EmblemWatermark: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none select-none z-[1] flex items-center justify-center overflow-hidden"
    >
      {/* Subtle imperial gold radial halo */}
      <div
        className="absolute w-[680px] h-[680px] rounded-full opacity-[0.09]"
        style={{
          background:
            'radial-gradient(circle, rgba(212,175,55,0.45) 0%, rgba(30,58,138,0.22) 45%, transparent 72%)',
        }}
      />

      {/* Concentric Royal Seal Ring */}
      <div className="relative flex items-center justify-center">
        <div className="absolute w-[480px] h-[480px] sm:w-[590px] sm:h-[590px] rounded-full border border-amber-400/[0.08] ring-1 ring-amber-300/[0.05] ring-offset-[18px] ring-offset-transparent" />

        <img
          src={upscLogoImg}
          alt=""
          draggable={false}
          className="w-[340px] h-[340px] sm:w-[460px] sm:h-[460px] md:w-[520px] md:h-[520px] object-contain opacity-[0.12] drop-shadow-[0_0_32px_rgba(212,175,55,0.25)]"
        />
      </div>
    </div>
  );
};
