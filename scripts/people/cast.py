# Who walks the streets: every person's body, clothes, hair and face. Children's bodies are worked on at a grown-up's
# height (tall) and scaled down to their own (height) in the file.
SKIN = dict(light=(0.80, 0.62, 0.52), olive=(0.74, 0.55, 0.44), tan=(0.68, 0.49, 0.38))
DARK, BROWN, CHESTNUT, GREY, WHITE = (0.10, 0.07, 0.055), (0.17, 0.10, 0.07), (0.30, 0.18, 0.11), (0.42, 0.40, 0.38), (0.66, 0.64, 0.61)
def body(sex, old=0.0, heavy=0.0, stocky=0.0, slim=0.0, strong=0.0, child=False, **face):
    a = {f'macrodetails/caucasian-{sex}-child': 1.0, f'macrodetails/universal-{sex}-child-averagemuscle-averageweight': 1.0 - heavy, f'macrodetails/universal-{sex}-child-averagemuscle-maxweight': heavy} if child else {}
    if not child:
        for age, k in (('young', 1 - old), ('old', old)):
            if k > 0: a[f'macrodetails/caucasian-{sex}-{age}'] = k; u = f'macrodetails/universal-{sex}-{age}-'; a[u + 'averagemuscle-averageweight'] = k * (1 - heavy - stocky - slim - strong); a[u + 'averagemuscle-maxweight'] = k * stocky; a[u + 'minmuscle-maxweight'] = k * heavy; a[u + 'averagemuscle-minweight'] = k * slim; a[u + 'maxmuscle-averageweight'] = k * strong
    for n, k in face.items():
        g, t = n.split('_', 1); t = g + '-' + t.replace('_', '-')
        for s in (('l-', 'r-') if g == 'cheek' else ('',)): a[f'{g}/{s}{t}'] = k
    return {n: k for n, k in a.items() if k}
CAST = dict(
    man=dict(sex='man', height=1.77, targets=body('male', 0.25, stocky=0.2), top='shirt', low='trousers', hair='short', color=DARK, skin='olive', stubble=0.3),
    woman=dict(sex='woman', height=1.65, targets=body('female'), top='blouse', low='skirt', hair='pony', color=BROWN, skin='light'),
    student=dict(sex='man', height=1.80, targets=body('male', 0.0, slim=0.55, nose_hump_incr=0.5, head_oval=0.6, chin_width_decr=0.4), top='tee', low='trousers', hair='short', color=CHESTNUT, skin='light', stubble=0.1, extra=['backpack', 'phone']),
    boss=dict(out=17, sex='man', height=1.74, targets=body('male', 0.45, heavy=0.5, nose_volume_incr=0.5, head_round=0.6, head_fat_incr=0.5), top='shirt', low='trousers', hair='bald', color=(0.16, 0.13, 0.12), skin='olive', stubble=0.25, moustache=0.9, extra=['glasses']),
    elder=dict(sex='man', height=1.69, targets=body('male', 0.82, stocky=0.3, nose_hump_incr=0.8, nose_scale_depth_incr=0.4), top='shirt', low='trousers', hair='short', color=WHITE, skin='tan', stubble=0.35, moustache=0.9, extra=['cap']),
    beard=dict(sex='man', height=1.83, targets=body('male', 0.15, strong=0.5, stocky=0.3, nose_scale_vert_incr=0.5, head_square=0.5, chin_width_incr=0.4), top='tee', low='trousers', hair='crop', color=DARK, skin='tan', stubble=0.95, moustache=0.9),
    girlfriend=dict(sex='woman', height=1.70, targets=body('female', 0.0, slim=0.4, head_oval=0.6, nose_scale_horiz_decr=0.4), top='tee', low='trousers', hair='long', color=DARK, skin='light', extra=['bag']),
    mother=dict(out=9, sex='woman', height=1.63, targets=body('female', 0.28, heavy=0.14, nose_hump_incr=0.4, head_round=0.4), top='long', low='trousers', hair='bob', color=CHESTNUT, skin='olive', extra=['bag']),
    matron=dict(out=14, sex='woman', height=1.60, targets=body('female', 0.62, heavy=0.45, nose_hump_incr=0.5, head_fat_incr=0.3), top='long', low='longskirt', hair='bun', color=GREY, skin='olive', extra=['bag']),
    scarf=dict(out=9, sex='woman', height=1.64, targets=body('female', 0.2, stocky=0.4, head_oval=0.4, nose_scale_vert_incr=0.3), top='long', low='longskirt', hair='scarf', color=DARK, skin='olive', extra=['phone']),
    boy=dict(out=11, sex='man', height=1.36, tall=1.72, targets=body('male', child=True), top='tee', low='trousers', hair='crop', color=BROWN, skin='light', stubble=0, extra=['backpack']),
    girl=dict(out=15, sex='woman', height=1.24, tall=1.65, targets=body('female', child=True), top='tee', low='skirt', hair='pony', color=CHESTNUT, skin='light'),
)
