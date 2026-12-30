import React from 'react';
import {
  Baby,
  Briefcase,
  Bus,
  Dumbbell,
  HeartPulse,
  Home,
  Sailboat,
  ShoppingBag,
  Sparkles,
  Tag,
  TrendingUp,
  Utensils,
} from 'lucide-react';

interface CategoryIconProps {
  icon: string;
  color: string;
  size?: number;
  badgeSize?: number;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  icon,
  color,
  size = 20,
  badgeSize = 44,
}) => {
  const renderIcon = () => {
    switch (icon) {
      case 'home':
        return <Home size={size} aria-hidden="true" />;
      case 'utensils':
        return <Utensils size={size} aria-hidden="true" />;
      case 'shopping-bag':
        return <ShoppingBag size={size} aria-hidden="true" />;
      case 'sailboat':
        return <Sailboat size={size} aria-hidden="true" />;
      case 'bus':
        return <Bus size={size} aria-hidden="true" />;
      case 'heart-pulse':
        return <HeartPulse size={size} aria-hidden="true" />;
      case 'dumbbell':
        return <Dumbbell size={size} aria-hidden="true" />;
      case 'baby':
        return <Baby size={size} aria-hidden="true" />;
      case 'briefcase':
        return <Briefcase size={size} aria-hidden="true" />;
      case 'sparkles':
        return <Sparkles size={size} aria-hidden="true" />;
      case 'trending-up':
        return <TrendingUp size={size} aria-hidden="true" />;
      default:
        return <Tag size={size} aria-hidden="true" />;
    }
  };

  return (
    <span
      className="cat-badge"
      style={{
        width: badgeSize,
        height: badgeSize,
        background: `linear-gradient(145deg, ${color}ee, ${color}cc)`,
        boxShadow: `0 10px 20px -8px ${color}88, inset 0 1px 1px rgba(255,255,255,0.45)`,
      }}
    >
      {renderIcon()}
    </span>
  );
};
