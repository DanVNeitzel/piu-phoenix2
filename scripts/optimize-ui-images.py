"""Lossless UI variants. Requires Pillow: python scripts/optimize-ui-images.py [--check]."""
import argparse
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ARTWORK = ['arrow_blue_shift_l', 'arrow_blue_shift_r', 'arrow_red_shift_l', 'arrow_red_shift_r',
           'BAD', 'GOOD', 'GREAT', 'MISS', 'PERFECT', 'bg_hdouble', 'Circle_Double_Diff_Eval',
           'Circle_H_Double_Diff_Eval', 'Circle_Single_Diff_Eval', 'NEXT_STAGE', 'NEXT_STAGE_bg',
           'PHOENIX2_NEXT_STAGE', 'press_center_step', 'READY', 'step']


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    files = [ROOT/'assets/img/mainLogo_phx2.png']
    files += [ROOT/'assets/img/phx2'/f'{name}.png' for name in ARTWORK]
    files += sorted((ROOT/'assets/img/phx2/grades').glob('*.png'))
    before = after = 0
    for source in files:
        target = source.with_suffix('.webp')
        with Image.open(source) as original:
            if not args.check:
                original.save(target, 'WEBP', lossless=True, method=6, exact=True,
                              icc_profile=original.info.get('icc_profile', b''))
            with Image.open(target) as optimized:
                assert original.size == optimized.size, f'Dimensions changed: {source.name}'
                assert original.info.get('icc_profile', b'') == optimized.info.get('icc_profile', b''), \
                    f'Color profile changed: {source.name}'
                assert original.convert('RGBA').tobytes() == optimized.convert('RGBA').tobytes(), \
                    f'Pixels changed: {source.name}'
        assert target.stat().st_size < source.stat().st_size, f'No size improvement: {source.name}'
        before += source.stat().st_size
        after += target.stat().st_size
    print(f'{len(files)} images: {before/1048576:.2f} -> {after/1048576:.2f} MiB; identical RGBA pixels.')


if __name__ == '__main__':
    main()
