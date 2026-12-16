// Several photos per kind of dish so a week doesn't look like one meal. Where a photo clearly shows
// meat, egg or cheese, `needs` keeps it off dishes without that food.
const EXTRA = {
  curry: [['curry2', 'chicken']], eggs: [['eggs2', 'egg']], noodles: [['noodles2', 'egg']], pasta: [['pasta2'], ['pasta3']],
  sandwich: [['sandwich2']], tacos: [['tacos2']], oatmeal: [['oatmeal2']], yogurt: [['yogurt2']], salad: [['salad2']], soup: [['soup2']],
  wrap: [['wrap2'], ['pita']], bowl: [['bowl2'], ['curry2', 'chicken']], tray: [['tray2', 'chicken']], friedrice: [['friedrice2', 'chicken']],
};
export const PHOTO_FILES = Object.values(EXTRA).flat().map(x => x[0]);

/** One photo per meal, taking turns within each kind. `meals` is a list of { photo, tags }. */
export function photosFor(meals) {
  const used = {};
  return meals.map(({ photo, tags }) => {
    const all = [photo, ...(EXTRA[photo] || []).filter(([, needs]) => !needs || tags.has(needs)).map(x => x[0])];
    used[photo] = (used[photo] ?? -1) + 1;
    return all[used[photo] % all.length];
  });
}
