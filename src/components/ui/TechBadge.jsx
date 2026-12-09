/**
 * TechBadge - Reusable technology tag component
 * Displays a technology name in a styled pill/badge format
 * Supports size variants: "sm" (default) or "md"
 * Supports variant: "default" or "accent" (vermillion)
 *
 * Not interactive, so no hover state: a badge that reacts to the pointer
 * reads as a button and then does nothing when clicked.
 */
const TechBadge = ({ name, size = "sm", variant = "default" }) => {
  const sizeClasses = {
    sm: "px-3 py-1 text-xs",
    md: "px-4 py-1.5 text-sm",
  };

  const variantClasses = {
    default: "border-brown/20 bg-beige text-brown",
    accent: "border-vermillion/30 bg-beige text-vermillion",
  };

  return (
    <div
      className={`inline-flex items-center rounded-full border font-medium ${sizeClasses[size]} ${variantClasses[variant]}`}
    >
      {name}
    </div>
  );
};

export default TechBadge;
