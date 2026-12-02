const base = `${import.meta.env.BASE_URL}demo-satellite/`;
function makeImages(name, width, height, maskViewBox, maskPath) {
  return {
    before: `${base}${name}-before.webp`,
    after: `${base}${name}-after.webp`,
    analysis: `${base}${name}-analysis.webp`,
    width, height, maskViewBox, maskPath,
  };
}
const IMAGE_SETS = {
  'DEMO-SN-01': makeImages('samnam', 1229, 1280, '0 0 1198 1248', 'M494 625 L520 584 L562 554 L589 536 L616 553 L601 578 L568 611 L539 642 Z'),
  'DEMO-OY-01': makeImages('onyang', 1580, 995, '0 0 1568 986', 'M675 448 L720 473 L803 500 L897 526 L980 562 L1063 609 L1128 664 L1104 687 L1035 714 L954 756 L838 806 L806 739 L770 670 L735 589 L700 520 Z'),
};
export function getSatelliteImages(id) { return IMAGE_SETS[id] || null; }
