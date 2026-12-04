// The stash and bag carry over from one opening of the chest to the next.
window.LOOT_STATE = window.LOOT_STATE || { gold: 21000000, bag: 68, max: 120 };

// The chest's loot. Gil's projects are in every chest; the rest is rolled fresh each time it opens.
(() => {
  const S = (icon, label, value) => ({ icon, label, value });   // one stat line: icon, label, value
  // Icons for stat lines
  const ATK = 'ico-crit', DEF = 'ico-defense', HP = 'ico-health', LUCK = 'ico-treasure', EYE = 'ico-search', COIN = 'ico-gold';

  // Always present, first, in their own "Artifact" tier: a Visit Site button in the panel, and soulbound (can't be sold).
  const PROJECTS = [
    { name: 'Excel Auditor', icon: 'item-proj-excel', big: 'item-proj-excel-big', rarity: 'artifact', type: 'Project: Excel Add-in', bound: true, value: 0,
      stats: [S(EYE, 'Formula Sight', '+100%'), S(ATK, 'Mouse Dependence', '−80%')],
      desc: 'A spellbook for the spreadsheet-sworn: it traces every formula to its source and binds the common labours to hotkeys.',
      visit: { href: 'https://excelauditor.innerfield.com/', label: 'Visit Site' } },
    { name: 'Yalla Type', icon: 'item-proj-yalla', big: 'item-proj-yalla-big', rarity: 'artifact', type: 'Project: Hebrew Touch Typing', bound: true, value: 0,
      stats: [S(ATK, 'Typing Speed', '+Yalla'), S(EYE, 'Peeking at Keys', '−100%')],
      desc: 'An enchanted keyboard that teaches the Hebrew letters, alef to tav, until the eyes never drop to the keys.',
      visit: { href: 'https://yalla.innerfield.com/', label: 'Visit Site' } },
  ];

  // The loot table. In a stat value or a count, {a-b} is rolled anew for every chest (whole numbers, a to b).
  // v: what one sells for, a number or a [low, high] range. n: how many come in a stack, as [low, high].
  const I = (rarity, name, icon, type, v, stats, desc, more) => Object.assign({ rarity, name, icon: 'item-' + icon, type, v, stats, desc }, more);
  const POOL = [
    // ---- legendary ----
    I('legendary', 'Crown of the Deep', 'crown', 'Head Armor', 6000, [S(DEF, 'Defense', '+128'), S(HP, 'Max Health', '+820'), S(LUCK, 'Treasure Find', '+10%')],
      'A royal crown forged in the heart of the cavern realm. Heavy lies the head, so mostly it sits in the chest.', { big: 'item-crown-big' }),
    I('legendary', 'Phoenixguard Cuirass', 'cuirass', 'Chest Armor', [7000, 9000], [S(DEF, 'Armor', '+{90-104}'), S(HP, 'All Damage Resist', '+{12-16}%'), S(ATK, 'Rebirths Left', '{0-1}')],
      'Burns with the resilience of rebirth itself. Dry clean only.'),
    I('legendary', 'Enchanted Circlet', 'circlet', 'Head Armor', [5000, 6500], [S(DEF, 'Defense', '+{120-140}'), S(ATK, 'Crit Chance', '+{5-7}%')],
      'Said to sharpen the mind and senses. Results vary by mind.'),
    I('legendary', 'Vault Seal', 'seal', 'Relic', [4000, 6000], [S(LUCK, 'Rare Drop Rate', '+{15-22}%'), S(EYE, 'Vaults Unlocked', '1, this one')],
      'A sigil that opens sealed vaults. This one was already open, so: well done.'),
    I('legendary', 'Jeweled Keepsake Box', 'box', 'Container', [3500, 5000], [S(LUCK, 'Random Epic Item', '+1'), S(EYE, 'Contents', 'A smaller box')],
      'A small chest, found inside a chest. It is chests all the way down.'),
    // ---- epic ----
    I('epic', 'Orrery of Overthinking', 'orrery', 'Trinket', 2400, [S(ATK, 'Experience', '+10%'), S(DEF, 'Decisions Made', '−40%')],
      'A model of the heavens. Consult it before any decision, then consult it again to be sure.'),
    I('epic', 'Tome of Footnotes', 'tome', 'Tome', 1800, [S(ATK, 'Intellect', '+3'), S(HP, 'Party Invitations', '−2')],
      'Bound in gold leaf. The main text runs two pages; the footnotes run nine hundred.'),
    I('epic', 'Occam\'s Dagger', 'dagger', 'One-hand Weapon', 2200, [S(ATK, 'Attack', '+12'), S(ATK, 'Crit Chance', '+4%')],
      'Cuts any problem down to its simplest explanation. Light enough to forget you are carrying it.'),
    I('epic', 'Mildly Magic Crystals', 'crystals', 'Crafting Material', 80, [S(LUCK, 'Crafting Material', '+{n}')],
      'They glow. They hum. Nobody has worked out what else they do.', { n: [3, 9] }),
    I('epic', 'Runebound Greatsword', 'greatsword', 'Two-hand Weapon', [2600, 3400], [S(ATK, 'Attack', '+{50-64}'), S(ATK, 'Crit Chance', '+{10-14}%'), S(DEF, 'Doorways Cleared', '−{1-3}')],
      'The runes hum with contained power. It does not know the words either.'),
    I('epic', 'Gemmed Bracers', 'gembracers', 'Wrist Armor', [1500, 2100], [S(ATK, 'Attack Power', '+{20-28}'), S(LUCK, 'Mining Yield', '+{8-12}%')],
      'Inlaid with resonant crystals that lend strength, endurance and a faint ringing in the ears.'),
    I('epic', 'Scroll of Stoneward', 'scroll', 'Spell Scroll', [900, 1400], [S(DEF, 'Damage Reduction', '+{20-28}%'), S(ATK, 'Movement Speed', '−{15-30}%')],
      'Hardens the body like living stone. Stairs become a problem.'),
    I('epic', 'Explorer\'s Compass', 'compass', 'Trinket', [1200, 1800], [S(ATK, 'Exploration XP', '+{20-30}%'), S(EYE, 'Points', 'Elsewhere')],
      'Attuned to the cavern\'s ley lines. Points firmly at wherever you are not.'),
    I('epic', 'Sunstone Fragment', 'sunstone', 'Crafting Material', [300, 420], [S(DEF, 'Light Resistance', '+{10-14}%'), S(LUCK, 'Upgrade Material', '+{n}')],
      'Formed under immense pressure. Relatable.', { n: [1, 3] }),
    I('epic', 'Sticky Honey Cake', 'cake', 'Food', [450, 700], [S(HP, 'Health', '+{350-450}'), S(HP, 'All Regeneration', '+{8-12}%'), S(DEF, 'Grip', 'Permanent')],
      'Sticks to your fingers, your gear and your memory.'),
    // ---- rare ----
    I('rare', 'Hourglass of Patience', 'hourglass', 'Relic', 950, [S(ATK, 'Patience', '+10%'), S(HP, 'Time Remaining', 'Unclear')],
      'Shows exactly how long you have been staring at it.'),
    I('rare', 'Half-Full Chalice', 'chalice', 'Relic', 1100, [S(LUCK, 'Treasure Find', '+10%'), S(DEF, 'Outlook', 'Half full')],
      'Or half empty. The analysts remain divided.'),
    I('rare', 'Elixir of Second Wind', 'potion', 'Potion', 120, [S(HP, 'Health', '+500'), S(HP, 'Optimism', '+10, briefly')],
      'Restores vitality and resilience. Tastes strongly of cold coffee.', { n: [1, 3] }),
    I('rare', 'Sapphire, Probably', 'sapphire', 'Gem', 240, [S(LUCK, 'Upgrade Material', '+{n}')],
      'The vendor was fairly sure. It is blue, at any rate.', { n: [1, 4] }),
    I('rare', 'Slightly Cursed Emerald', 'emerald', 'Gem', 100, [S(LUCK, 'Upgrade Material', '+{n}'), S(ATK, 'Luck', '−1')],
      'The curse is minor. Mostly stubbed toes.', { n: [1, 4] }),
    I('rare', 'Flawless Diamond', 'diamond', 'Gem', 750, [S(LUCK, 'Premium Material', '+{n}')],
      'Flawless, unlike a security plan that hangs the key right beside the chest.', { n: [1, 3] }),
    I('rare', 'Miner\'s Lantern', 'lantern', 'Off-hand', [380, 560], [S(EYE, 'Vision Range', '+{30-45}'), S(ATK, 'Moth Attraction', '+{10-25}%')],
      'Pierces the deepest gloom and reveals exactly how lost you are.'),
    I('rare', 'Relic Map', 'map', 'Quest Item', [300, 500], [S(LUCK, 'Treasure Find', '+{10-18}%'), S(EYE, 'Reveals', 'This chest')],
      'X marks the spot. The spot is this chest. You are welcome.'),
    I('rare', 'Crystal Pendant', 'pendant', 'Neck', [520, 780], [S(ATK, 'Mana', '+{150-220}'), S(ATK, 'Skill Cooldown', '−{3-6}%')],
      'Steadily restores magical energy. The chain was sold separately.'),
    I('rare', 'Arcanite Ingot', 'ingot', 'Crafting Material', [260, 340], [S(LUCK, 'Upgrade Success', '+{8-12}%'), S(DEF, 'Carry Weight', '−{10-20}')],
      'Infused with lingering arcane power. Heavier than it has any right to be.', { n: [1, 3] }),
    I('rare', 'Guard Captain\'s Helm', 'helm', 'Head Armor', [600, 900], [S(DEF, 'Armor', '+{36-46}'), S(DEF, 'Block Chance', '+{8-12}%'), S(EYE, 'Peripheral Vision', '−{30-50}%')],
      'A symbol of steadfast duty. The plume is on back order.'),
    I('rare', 'Gem Pouch', 'pouch', 'Container', [400, 650], [S(LUCK, 'Gemstones', '{1-3}'), S(LUCK, 'Extra Gem Drop', '+{3-6}%')],
      'High-grade gemstones from the cavern\'s richest seams. Rattles like a guilty conscience.'),
    I('rare', 'Decorative Amethyst', 'amethyst', 'Crafting Material', [150, 220], [S(LUCK, 'Crafting Material', '+{n}')],
      'Hums with latent arcane energy. Nobody has asked it to stop.', { n: [2, 6] }),
    I('rare', 'Roast Chicken Dinner', 'chicken', 'Food', [180, 260], [S(HP, 'Health', '+{400-550}'), S(ATK, 'Well-Fed: XP Gain', '+{4-6}%')],
      'Still warm. Best not to wonder how, in a locked chest.'),
    I('rare', 'Questionable Stew', 'stew', 'Food', [90, 150], [S(HP, 'Health', '+{250-350}'), S(LUCK, 'Random Minor Buff', '+1'), S(DEF, 'Chance of Regret', '{10-20}%')],
      'Made from "various" cavern ingredients. Delicious, if you are brave.'),
    // ---- uncommon ----
    I('uncommon', 'Rune-Inscribed Chisel', 'chisel', 'Tool', [120, 190], [S(ATK, 'Mining Speed', '+{12-20}'), S(LUCK, 'Resource Yield', '+{3-6}%')],
      'Etched with ancient runes. Translated, they read "this end toward stone".'),
    I('uncommon', 'Cave Cheese Wedge', 'cheese', 'Food', [40, 70], [S(HP, 'Health', '+{120-180}'), S(DEF, 'Cold Resistance', '+{3-7}%')],
      'Aged in the caves. The blue bits are either mould or ore.', { n: [1, 3] }),
    I('uncommon', 'Smoked Fish', 'fish', 'Food', [45, 80], [S(HP, 'Health', '+{150-220}'), S(ATK, 'Stamina', '+{15-25}')],
      'A bit fishy, but in a good way. Do not ask where the lake is.', { n: [1, 3] }),
    I('uncommon', 'Salted Nuts Pouch', 'nuts', 'Food', [50, 90], [S(HP, 'Health', '+{120-200}'), S(LUCK, 'Luck', '+{3-6}%')],
      'Simple, satisfying and suspiciously lucky.'),
    I('uncommon', 'Pickled Mushrooms', 'mushrooms', 'Food', [35, 65], [S(HP, 'Health', '+{80-140}'), S(DEF, 'Poison Resistance', '+{6-12}%'), S(ATK, 'Nausea Chance', '{3-8}%')],
      'Of unknown origin. Adventurers swear by them, mostly afterwards.'),
    I('uncommon', 'Miner\'s Jerky', 'jerky', 'Food', [40, 75], [S(HP, 'Health', '+{180-260}'), S(ATK, 'Chewing Time', '{2-6} hours')],
      'Tough enough to outlast a long shift underground, and the miner.', { n: [1, 4] }),
    // ---- common ----
    I('common', 'Lump of Stone', 'stone', 'Junk', [1, 3], [S(ATK, 'Throw Damage', '+{1-3}'), S(DEF, 'Carry Weight', '−{20-50}'), S(EYE, 'Other Effects', 'None')],
      'A perfectly average lump of stone. It is a stone. What more do you want?', { n: [1, 4] }),
    I('common', 'Rusty Sword', 'sword', 'One-hand Weapon', [15, 40], [S(ATK, 'Attack', '+{3-8}'), S(ATK, 'Tetanus Chance', '+{2-9}%')],
      'It still swings. Mostly it is the rust doing the damage.'),
    I('common', 'Worn Leather Boots', 'boots', 'Feet Armor', [20, 45], [S(DEF, 'Armor', '+{4-9}'), S(ATK, 'Movement Speed', '+{1-3}%')],
      'Shaped by many long miles, all of them someone else\'s.'),
    I('common', 'Cracked Buckler', 'buckler', 'Shield', [15, 35], [S(DEF, 'Block Chance', '+{6-14}%'), S(DEF, 'Armor', '+{3-7}')],
      'Blocks most things. The crack lets the rest through.'),
    I('common', 'Frayed Gloves', 'gloves', 'Hand Armor', [10, 30], [S(DEF, 'Armor', '+{2-5}'), S(ATK, 'Fingers Covered', '{6-9} of 10')],
      'Preferred by archers of little means and fewer options.'),
    I('common', 'Splintered Spear', 'spear', 'Two-hand Weapon', [20, 45], [S(ATK, 'Attack', '+{5-10}'), S(ATK, 'Reach', '+{3-6}%'), S(HP, 'Splinters', '+{1-4}')],
      'A simple weapon, dangerous at both ends.'),
    I('common', 'Dented Greaves', 'greaves', 'Leg Armor', [25, 55], [S(DEF, 'Armor', '+{8-16}'), S(EYE, 'Dents', '{3-12}')],
      'Each dent is a lesson the previous owner declined to learn.'),
    I('common', 'Bent Dagger', 'bentdagger', 'One-hand Weapon', [10, 30], [S(ATK, 'Attack', '+{3-6}'), S(ATK, 'Crit Chance', '+{1-3}%')],
      'Stabs around corners. Not on purpose.'),
    I('common', 'Copper Bracers', 'copperbracers', 'Wrist Armor', [20, 40], [S(DEF, 'Armor', '+{5-10}'), S(DEF, 'Fire Resistance', '+{2-5}')],
      'Sturdy and easy to maintain. Turns the wrists green at no extra charge.'),
    I('common', 'Stale Bread Loaf', 'bread', 'Food', [3, 8], [S(HP, 'Health', '+{60-120}'), S(ATK, 'Blunt Damage', '+{2-5}')],
      'Hard, dry and stubbornly edible. Pairs well with lower expectations.', { n: [1, 3] }),
    I('common', 'Dented Tin Cup', 'cup', 'Trinket', [5, 15], [S(ATK, 'Max Mana', '+{5-12}'), S(DEF, 'Durability', 'Unbreakable')],
      'Has survived many bad decisions, none of them its own.'),
    I('common', 'Half-Eaten Apple', 'apple', 'Food', [1, 4], [S(HP, 'Health', '+{30-60}'), S(LUCK, 'Chance of a Worm', '{5-15}%')],
      'Still good, mostly. Someone else was not very hungry, apparently.'),
    I('common', 'Old Pair of Socks', 'socks', 'Feet Armor', [2, 6], [S(ATK, 'Stealth', '+{3-6}%'), S(HP, 'Charisma', '−{1-3}')],
      'Worn, warm and worryingly damp. A true adventurer\'s spare.'),
    I('common', 'Cave Onions', 'onions', 'Food', [4, 9], [S(HP, 'Health', '+{80-140}'), S(HP, 'Charisma', '−{1-2}')],
      'Keeps vampires away. Also everyone else.', { n: [2, 5] }),
  ];

  // What a chest holds: how many things besides the projects and the gold, how likely each tier is, and its gold.
  const SLOTS = 15, COUNT = [5, 10];
  const ODDS = { common: 40, uncommon: 26, rare: 22, epic: 9, legendary: 3 }, MOST = { legendary: 1, epic: 2 };
  const TIERS = ['artifact', 'legendary', 'epic', 'rare', 'uncommon', 'common'];
  const GOLD = [[250, 6], [500, 10], [750, 8], [1000, 10], [1500, 8], [2000, 7], [2500, 6], [3000, 4], [5000, 3], [7500, 2], [10000, 1], [25000, 0.4]];   // [amount, weight]: always round
  const GOLD_LINES = [   // one is drawn for the coins
    ['Unguarded Gold', 'Nobody was guarding it. That is usually a bad sign.', 'Questions Asked', '0'],
    ['Unattended Gold', 'Finders keepers. The losers were not available for comment.', 'Receipts', 'None'],
    ['Loose Change', 'Whoever lost this is having a worse day than you.', 'Previous Owners', 'Unknown'],
    ['Petty Cash', 'Unbudgeted, unaudited and now yours.', 'Paperwork', '0 forms'],
  ];

  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const weighted = pairs => { let r = Math.random() * pairs.reduce((s, p) => s + p[1], 0); for (const p of pairs) if ((r -= p[1]) < 0) return p[0]; return pairs[0][0]; };
  const round = v => v < 20 ? v : v < 200 ? Math.round(v / 5) * 5 : v < 2000 ? Math.round(v / 10) * 10 : Math.round(v / 50) * 50;   // prices look like prices
  const fill = (s, n) => String(s).replace(/\{n\}/g, n).replace(/\{(\d+)-(\d+)\}/g, (_, a, b) => rnd(+a, +b));

  // one thing from the table, with its numbers rolled; top: take the highest numbers (for checking that everything fits)
  function make(def) {
    const n = def.n ? rnd(def.n[0], def.n[1]) : 0, each = Array.isArray(def.v) ? round(rnd(def.v[0], def.v[1])) : def.v;
    const it = { name: def.name, icon: def.icon, big: def.big, rarity: def.rarity, type: def.type, desc: def.desc,
      stats: def.stats.map(s => S(s.icon, s.label, fill(s.value, n || 1))), value: each * (n || 1) };
    if (n > 1) it.count = n;
    return it;
  }
  function roll() {
    const want = Math.min(rnd(COUNT[0], COUNT[1]), SLOTS - PROJECTS.length - 1), left = POOL.slice(), had = {}, out = [];
    while (out.length < want && left.length) {
      const tier = weighted(Object.entries(ODDS).filter(([t]) => (had[t] || 0) < (MOST[t] || 99) && left.some(d => d.rarity === t)
        && (out.length || !['common', 'uncommon'].includes(t))));   // the first pick is rare or better, so no chest is all junk
      const of = left.filter(d => d.rarity === tier), def = of[rnd(0, of.length - 1)];
      left.splice(left.indexOf(def), 1); had[tier] = (had[tier] || 0) + 1; out.push(make(def));
    }
    out.sort((a, b) => TIERS.indexOf(a.rarity) - TIERS.indexOf(b.rarity));   // sorted by tier (Gil), as drawn within a tier
    const amount = weighted(GOLD), g = GOLD_LINES[rnd(0, GOLD_LINES.length - 1)];
    const gold = { name: g[0], gold: true, value: amount, icon: 'item-coins', rarity: 'common', count: amount.toLocaleString('en-US'), type: 'Currency', stats: [S(COIN, g[2], g[3])], desc: g[1] };
    return [...PROJECTS.map(p => Object.assign({}, p)), ...out, gold];
  }

  // The next chest is rolled ahead of time, so its pictures are already loaded when the lid opens.
  let next = null;
  const prepare = () => { next = roll(); for (const it of next) for (const k of [it.icon, it.big]) if (k) new Image().src = 'assets/loot/' + k + '.webp'; };
  prepare();

  window.LOOT_HOARD = {
    title: 'Artificer\'s Cache',
    heading: 'Loot Contents',
    slots: SLOTS,
    state: window.LOOT_STATE,
    roll() { const items = next || roll(); next = null; setTimeout(prepare, 1500); return items; },   // the contents of one opening
    pool: POOL, make,                                                                               // for checks
    get items() { return this.roll(); },
    actions: [
      { label: 'Take All', icon: 'ico-take', primary: true, do: 'takeAll' },
      { label: 'Add to Inventory', icon: 'ico-sack', do: 'store' },
      { label: 'Sell', icon: 'ico-gold', do: 'sell' },
      { label: 'Close', close: true },
    ],
  };
})();
