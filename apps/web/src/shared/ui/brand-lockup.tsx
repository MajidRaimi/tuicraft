import Image from "next/image";

const RATIO = 1113 / 256;

export function BrandLockup({ height = 26 }: { height?: number }) {
  const width = Math.round(height * RATIO);
  return (
    <>
      <Image
        src="/brand/lockup-horizontal-light.svg"
        alt="tuicraft"
        width={width}
        height={height}
        priority
        className="when-light block"
      />
      <Image
        src="/brand/lockup-horizontal-dark.svg"
        alt="tuicraft"
        width={width}
        height={height}
        priority
        className="when-dark block"
      />
    </>
  );
}
