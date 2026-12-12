// Ember Ledger — card, enemy, relic, potion and event data.
// Every name here is original to this game. A card's fx is a list of effects
// the engine applies in order; up overrides fields for the upgraded copy.
'use strict';
const CARDS = {
  // --- starter deck ---
  strike:      {name:'Ember Strike', cost:1, type:'attack', rarity:'starter', icon:'🗡️', fx:[['dmg',6]], up:{fx:[['dmg',9]]}},
  guard:       {name:'Ashen Guard', cost:1, type:'skill', rarity:'starter', icon:'🛡️', fx:[['block',5]], up:{fx:[['block',8]]}},
  // --- common ---
  jab:         {name:'Cinder Jab', cost:0, type:'attack', rarity:'common', icon:'✨', fx:[['dmg',3]], up:{fx:[['dmg',5]]}},
  slag:        {name:'Heavy Slag', cost:2, type:'attack', rarity:'common', icon:'⛏️', fx:[['dmg',14]], up:{fx:[['dmg',19]]}},
  twins:       {name:'Twin Sparks', cost:1, type:'attack', rarity:'common', icon:'🎆', fx:[['dmg',4],['dmg',4]], up:{fx:[['dmg',5],['dmg',5]]}},
  sweep:       {name:'Sweeping Ash', cost:1, type:'attack', rarity:'common', icon:'🌪️', fx:[['aoe',5]], up:{fx:[['aoe',8]]}},
  quill:       {name:'Piercing Quill', cost:1, type:'attack', rarity:'common', icon:'🪶', fx:[['pierce',7]], up:{fx:[['pierce',10]]}},
  brace:       {name:'Brace', cost:1, type:'skill', rarity:'common', icon:'🧱', fx:[['block',8]], up:{fx:[['block',11]]}},
  sidestep:    {name:'Sidestep', cost:0, type:'skill', rarity:'common', icon:'👣', fx:[['block',4]], up:{fx:[['block',7]]}},
  readroom:    {name:'Read the Room', cost:0, type:'skill', rarity:'common', icon:'👁️', fx:[['draw',2],['exhaust']], up:{fx:[['draw',3],['exhaust']]}},
  stoke:       {name:'Stoke the Coals', cost:0, type:'skill', rarity:'common', icon:'🔥', fx:[['energy',2],['exhaust']], up:{fx:[['energy',3],['exhaust']]}},
  patch:       {name:'Patchwork', cost:1, type:'skill', rarity:'common', icon:'🩹', fx:[['heal',4],['exhaust']], up:{fx:[['heal',7],['exhaust']]}},
  smoke:       {name:'Smoke Veil', cost:1, type:'skill', rarity:'common', icon:'🌫️', fx:[['weakAll',2]], up:{fx:[['weakAll',3]]}},
  mark:        {name:'Mark Target', cost:1, type:'skill', rarity:'common', icon:'🎯', fx:[['vuln',2]], up:{fx:[['vuln',3]]}},
  kindle:      {name:'Kindle', cost:1, type:'attack', rarity:'common', icon:'🕯️', fx:[['dmg',5],['burn',2]], up:{fx:[['dmg',7],['burn',3]]}},
  // --- uncommon ---
  storm:       {name:'Ledger Storm', cost:2, type:'attack', rarity:'uncommon', icon:'⛈️', fx:[['aoe',9],['draw',1]], up:{fx:[['aoe',12],['draw',1]]}},
  execute:     {name:"Executioner's Note", cost:2, type:'attack', rarity:'uncommon', icon:'📜', fx:[['dmg',12],['bonusVuln',8]], up:{fx:[['dmg',16],['bonusVuln',10]]}},
  bloodink:    {name:'Blood Ink', cost:0, type:'skill', rarity:'uncommon', icon:'🩸', fx:[['loseHp',3],['draw',3]], up:{fx:[['loseHp',3],['draw',4]]}},
  bulwark:     {name:'Bulwark', cost:2, type:'skill', rarity:'uncommon', icon:'🏰', fx:[['block',16]], up:{fx:[['block',22]]}},
  riposte:     {name:'Riposte', cost:1, type:'attack', rarity:'uncommon', icon:'🤺', fx:[['block',6],['dmg',6]], up:{fx:[['block',8],['dmg',9]]}},
  cinderrain:  {name:'Cinder Rain', cost:2, type:'attack', rarity:'uncommon', icon:'☄️', fx:[['aoe',4],['burnAll',3]], up:{fx:[['aoe',6],['burnAll',4]]}},
  siphon:      {name:'Siphon Script', cost:1, type:'attack', rarity:'uncommon', icon:'🦇', fx:[['dmg',7],['heal',3]], up:{fx:[['dmg',10],['heal',4]]}},
  sharpen:     {name:'Sharpen', cost:1, type:'skill', rarity:'uncommon', icon:'🔪', fx:[['strength',1],['draw',1]], up:{fx:[['strength',2],['draw',1]]}},
  momentum:    {name:'Momentum', cost:1, type:'attack', rarity:'uncommon', icon:'🎢', fx:[['dmgPerCard',3]], up:{fx:[['dmgPerCard',4]]}},
  furnace:     {name:'Furnace Heart', cost:2, type:'power', rarity:'uncommon', icon:'❤️‍🔥', fx:[['strength',2]], up:{cost:1}},
  plated:      {name:'Plated Pages', cost:1, type:'power', rarity:'uncommon', icon:'📖', fx:[['plated',3]], up:{fx:[['plated',5]]}},
  embersoul:   {name:'Ember Soul', cost:1, type:'power', rarity:'uncommon', icon:'👻', fx:[['burnAura',2]], up:{fx:[['burnAura',3]]}},
  // --- rare ---
  audit:       {name:'Final Audit', cost:3, type:'attack', rarity:'rare', icon:'⚖️', fx:[['dmg',30]], up:{fx:[['dmg',40]]}},
  phoenix:     {name:'Phoenix Page', cost:2, type:'skill', rarity:'rare', icon:'🐦‍🔥', fx:[['heal',12],['exhaust']], up:{fx:[['heal',18],['exhaust']]}},
  inferno:     {name:'Inferno Ledger', cost:3, type:'attack', rarity:'rare', icon:'🌋', fx:[['aoe',10],['burnAll',5],['exhaust']], up:{fx:[['aoe',14],['burnAll',6],['exhaust']]}},
  timeledger:  {name:'Borrowed Hour', cost:0, type:'skill', rarity:'rare', icon:'⏳', fx:[['energy',2],['draw',2],['exhaust']], up:{fx:[['energy',2],['draw',3],['exhaust']]}},
  fortress:    {name:'Fortress of Margins', cost:3, type:'skill', rarity:'rare', icon:'🗼', fx:[['block',30]], up:{fx:[['block',40]]}},
  grand:       {name:'Grand Strategy', cost:2, type:'skill', rarity:'rare', icon:'♟️', fx:[['draw',4],['energy',1],['exhaust']], up:{fx:[['draw',5],['energy',1],['exhaust']]}},
  meteor:      {name:'Meteor Margin', cost:2, type:'attack', rarity:'rare', icon:'🌠', fx:[['random',8],['random',8],['random',8]], up:{fx:[['random',11],['random',11],['random',11]]}},
  berserk:     {name:'Berserk Ink', cost:1, type:'power', rarity:'rare', icon:'💢', fx:[['strength',3]], up:{fx:[['strength',4]]}},
};
const REWARD_POOL = Object.keys(CARDS).filter(id => CARDS[id].rarity !== 'starter');

// Enemy moves: [kind, value] — attack / multi (value per hit, hits in label) /
// defend / buff (strength) / weaken (player weak) / frail (player takes +50%).
const ENEMIES = {
  imp:     {name:'Soot Imp', icon:'👺', color:'#c9542c', shape:'horns', hp:[26,32], moves:[['attack',6],['attack',8],['defend',6]]},
  hound:   {name:'Cinder Hound', icon:'🐺', color:'#8a4a2b', shape:'beast', hp:[30,38], moves:[['attack',7],['multi',3,3],['attack',9]]},
  wraith:  {name:'Paper Wraith', icon:'👻', color:'#b9c4d6', shape:'ghost', hp:[24,30], moves:[['attack',5],['weaken',1],['attack',10]]},
  beetle:  {name:'Rust Beetle', icon:'🪲', color:'#7a5a2e', shape:'shell', hp:[38,46], moves:[['defend',10],['attack',8],['attack',11]]},
  moth:    {name:'Mirror Moth', icon:'🦋', color:'#8b6fd8', shape:'wings', hp:[28,36], moves:[['frail',1],['attack',8],['buff',2]]},
  golem:   {name:'Ink Golem', icon:'🗿', color:'#3c4450', shape:'golem', hp:[52,62], moves:[['attack',10],['defend',12],['attack',14]]},
  archivist:{name:'Thorn Archivist', icon:'🦉', color:'#4a6b3a', shape:'owl', hp:[42,50], moves:[['multi',4,2],['weaken',2],['attack',12]]},
  knight:  {name:'Ledger Knight', icon:'♞', color:'#5a6b8a', shape:'knight', hp:[74,86], elite:true, moves:[['attack',12],['defend',14],['multi',6,2],['buff',2]]},
  saint:   {name:'Wax Saint', icon:'🕯️', color:'#d8c9a0', shape:'saint', hp:[68,80], elite:true, moves:[['attack',11],['frail',1],['attack',16],['defend',10]]},
  auditor: {name:'THE AUDITOR', icon:'⚖️', color:'#2b2135', shape:'boss', hp:[148,148], boss:true,
            moves:[['attack',13],['multi',5,3],['buff',2],['attack',18],['weaken',2],['defend',16]]},
};
const RELICS = {
  bookmark:{name:'Brass Bookmark', icon:'🔖', text:'Draw 1 extra card on the first turn of each combat.'},
  kettle:  {name:'Iron Kettle', icon:'🫖', text:'Heal 4 HP after every combat.'},
  purse:   {name:'Bottomless Purse', icon:'👛', text:'Gain 40% more gold from combat.'},
  anvil:   {name:'Pocket Anvil', icon:'⚒️', text:'Start each combat with 1 Strength.'},
  shield:  {name:'Unburnt Shield', icon:'🛡️', text:'Your Block no longer expires at the start of your turn.'},
  candle:  {name:'Everlit Candle', icon:'🕯️', text:'Gain 1 extra Energy on the first turn of each combat.'},
  heart:   {name:'Ember Heart', icon:'❤️', text:'+12 Max HP, and heal 12.'},
  quillcase:{name:'Quill Case', icon:'🪶', text:'Card rewards offer 4 choices instead of 3.'},
  magnet:  {name:'Cinder Magnet', icon:'🧲', text:'Enemies start combat with 1 Burn.'},
  boots:   {name:'Ashwalker Boots', icon:'🥾', text:'Start each combat with 8 Block.'},
};
const POTIONS = {
  fire:  {name:'Fire Potion', icon:'🧪', text:'Deal 14 damage to a random enemy.', price:35},
  block: {name:'Stone Potion', icon:'⚗️', text:'Gain 14 Block.', price:35},
  energy:{name:'Spark Potion', icon:'🍶', text:'Gain 2 Energy.', price:40},
  heal:  {name:'Mending Draught', icon:'🍵', text:'Heal 12 HP.', price:45},
};
const EVENTS = [
  {id:'shrine', icon:'⛩️', title:'The Margin Shrine',
   text:'A shrine built into the blank margin of the world. Someone has left an offering bowl, and a space exactly the shape of a card.',
   choices:[
     {label:'<b>Offer a card</b> — remove a card from your deck', act:'remove'},
     {label:'<b>Pray</b> — heal 14 HP', act:'heal14'},
     {label:'<b>Take the offerings</b> — gain 55 gold, lose 6 HP', act:'greed'}]},
  {id:'scribe', icon:'✒️', title:'The Wandering Scribe',
   text:'An old scribe offers to copy one of your cards in a finer hand. "Upgrades," she says, "are just edits with confidence."',
   choices:[
     {label:'<b>Accept the edit</b> — upgrade a card', act:'upgrade'},
     {label:'<b>Buy ink</b> — pay 30 gold, gain a random relic', act:'buyRelic'},
     {label:'<b>Walk on</b>', act:'leave'}]},
  {id:'furnace', icon:'🔥', title:'The Sleeping Furnace',
   text:'Coals breathe slowly in the dark. Feed them something of yours and they may breathe back.',
   choices:[
     {label:'<b>Feed it blood</b> — lose 8 HP, gain 2 Max HP and a rare card', act:'bloodRare'},
     {label:'<b>Warm your hands</b> — heal 8 HP', act:'heal8'},
     {label:'<b>Leave it sleeping</b>', act:'leave'}]},
  {id:'gambler', icon:'🎲', title:'The Ash Gambler',
   text:'A figure of cinders shuffles a deck of blank cards. "One draw," it whispers. "The house keeps the ashes."',
   choices:[
     {label:'<b>Gamble 40 gold</b> — 55% to win 95 gold', act:'gamble'},
     {label:'<b>Ask for a card</b> — add a random uncommon card', act:'freeCard'},
     {label:'<b>Decline</b>', act:'leave'}]},
];
