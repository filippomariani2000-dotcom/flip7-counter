export default {
  version: 2, name: 'Majority wins', text: 'Two choices, the smaller side drinks', it: { name: 'Vince la maggioranza', text: 'Due scelte, beve chi è in minoranza' },
  group: 'party', icon: '⚖️', color: '#6a56d6', players: [5, 40],
  bots: 1, // bots at one level, in bot.js
  more: ['Nothing changes: everybody chooses at the same time, so a big table is not slower.', 'In a big group being nearly alone costs more: 2 sips up to a quarter of the votes, 3 sips under a tenth.'],
};
