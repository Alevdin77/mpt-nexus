export const BLACK_HOLE_SOURCE = { x: .701, y: .444, aspect: 16 / 9 };

/** One screen-space composition shared by the gas renderer and orbit particles. */
export function getBlackHoleScene(width, height, cinema = false) {
  const mobile = width <= 900;
  if (mobile && !cinema) {
    const small = width <= 620;
    return {
      centerX: width * .5,
      centerY: small ? 204 : 220,
      scale: Math.min(width * .95, small ? 270 : 300) / (Math.max(height, 1) * .3)
    };
  }
  return {
    centerX: width * (cinema || mobile ? .5 : .72),
    centerY: height * (cinema ? .5 : .43),
    scale: mobile ? Math.min(1.5, width / Math.max(height, 1) * 2.9) : cinema ? 1.95 : 1.65
  };
}
