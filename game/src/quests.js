// The parcel chain: eight deliveries, each recipient handing you the
// next parcel, so every task redraws the route across the archipelago.
import { PARCELS, PEOPLE, PARCEL_COUNT } from './config.js';
import { dist } from './random.js';

export function createQuest(world) {
  return {
    index: 0, // deliveries finished
    route: world.route,
    done: false,
    banner: '',
    bannerUntil: 0,
  };
}

export function currentTarget(world, quest) {
  if (quest.done) return null;
  return world.byId[quest.route[quest.index]];
}

export function taskText(world, quest) {
  if (quest.done) return 'All eight parcels delivered. The archipelago is yours.';
  const target = currentTarget(world, quest);
  const parcel = PARCELS[quest.index];
  const person = PEOPLE[quest.index];
  return `Deliver ${parcel} to ${person} at ${target.name}`;
}

export function taskDistance(player, world, quest) {
  const target = currentTarget(world, quest);
  if (!target) return 0;
  return Math.round(dist(player.x, player.y, target.x, target.y) / 10);
}

// Called each frame; returns 'delivered' or 'won' on the frame it lands.
// A delivery needs boots on the island: flying over the roof is not enough,
// which is what makes the foot half of the game matter.
export function stepQuest(player, world, quest, time) {
  if (quest.done || player.mode !== 'foot') return null;
  const target = currentTarget(world, quest);
  if (!target) return null;
  if (dist(player.x, player.y, target.x, target.y) > 120) return null;
  quest.index += 1;
  if (quest.index >= PARCEL_COUNT) {
    quest.done = true;
    quest.banner = 'CROWN BEACON LIT - every parcel home';
    quest.bannerUntil = time + 6;
    return 'won';
  }
  const next = currentTarget(world, quest);
  quest.banner = `Delivered! Next parcel: ${PARCELS[quest.index]} for ${next.name}`;
  quest.bannerUntil = time + 4.5;
  return 'delivered';
}

export function gradeFor(seconds, stamps, discovered) {
  const score = stamps * 40 + discovered * 150 - Math.floor(seconds);
  if (score >= 2600) return 'S - Postmaster of the Clouds';
  if (score >= 1900) return 'A - Swiftwing Courier';
  if (score >= 1200) return 'B - Trusted Post Runner';
  return 'C - Courier, parcels intact';
}
