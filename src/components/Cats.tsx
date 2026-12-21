import { CAT_IMAGES, type CatPose } from '../cats/catImages';

export type CatAnim = 'bob' | 'sway' | 'peek' | 'flop' | 'strut' | 'stretch' | 'none';

// A cat mascot. Width is fixed and height is automatic, so the artwork's
// aspect ratio is always preserved - cats are never distorted.
export function Cat({ pose, size = 80, anim = 'bob', className = '' }: {
  pose: CatPose;
  size?: number;
  anim?: CatAnim;
  className?: string;
}) {
  return (
    <img
      src={CAT_IMAGES[pose]}
      alt=""
      draggable={false}
      className={`cat cat-anim-${anim}${className ? ' ' + className : ''}`}
      style={{ width: size, height: 'auto' }}
    />
  );
}
