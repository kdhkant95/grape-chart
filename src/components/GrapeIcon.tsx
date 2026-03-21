import grapeLogoSrc from "@/assets/grape/grape-logo.png";

interface GrapeIconProps {
  size?: number;
  className?: string;
}

const GrapeIcon = ({ size = 24, className = "" }: GrapeIconProps) => (
  <img
    src={grapeLogoSrc}
    alt="포도알"
    width={size}
    height={size}
    className={className}
    draggable={false}
    style={{ display: "inline-block", flexShrink: 0 }}
  />
);

export default GrapeIcon;
