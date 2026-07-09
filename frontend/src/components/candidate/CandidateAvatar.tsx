interface CandidateAvatarProps {
  name: string;
  initials?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  imageUrl?: string;
}

export function CandidateAvatar({ name, initials, size = 'md', imageUrl }: Readonly<CandidateAvatarProps>) {
  const letters = initials ?? name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('');
  return (
    <span className={`candidate-avatar ${size}`}>
      {imageUrl ? <Image src={imageUrl} alt={name} fill sizes="104px" unoptimized /> : <b>{letters.toUpperCase()}</b>}
      <i />
    </span>
  );
}
import Image from 'next/image';
