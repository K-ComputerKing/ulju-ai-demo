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
  'DEMO-SN-01': { ...makeImages('samnam', 1280, 960, '0 0 1280 960', 'M727 284 L771 282 L820 311 L851 344 L867 384 L845 413 L813 424 L747 411 L722 391 L673 393 L651 380 L676 342 L702 305 Z M644 400 L671 413 L693 433 L680 456 L722 476 L765 435 L804 427 L822 447 L795 493 L771 524 L751 571 L731 615 L704 658 L680 707 L665 745 L627 745 L585 729 L529 725 L485 709 L462 682 L425 665 L413 635 L436 591 L469 556 L493 518 L531 489 L560 458 L607 429 Z M682 464 L709 478 L736 435 L695 420 Z'), video: `${base}samnam-scan.mp4` },
  'DEMO-OY-01': makeImages('onyang', 1580, 995, '0 0 1568 986', 'M675 448 L720 473 L803 500 L897 526 L980 562 L1063 609 L1128 664 L1104 687 L1035 714 L954 756 L838 806 L806 739 L770 670 L735 589 L700 520 Z'),
};
export function getSatelliteImages(id) { return IMAGE_SETS[id] || null; }
