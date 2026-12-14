import {canSpeak} from './social.mjs';
export const STORAGE_KEY = 'dimension-letters-oss:v1';
export function createWorld(name, id = crypto.randomUUID()) {
  return {id, name: clean(name), characters: [], messages: []};
}
function clean(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 4000) throw new Error('Enter 1–4000 characters.');
  return value.trim();
}
export function addCharacter(world, name, description, id = crypto.randomUUID()) {
  const character = {id, name: clean(name), description: clean(description)};
  world.characters.push(character); return character;
}
export function addMessage(world, sender, text, room = 'group', now = new Date().toISOString(), id = crypto.randomUUID()) {
  if (!canSpeak(world,sender,room)) throw new Error('Sender is not a member of this conversation.');
  const msg = {id, sender, text: clean(text), room, time: now};
  world.messages.push(msg); return msg;
}
export function demoReply(world, characterId, room) {
  const c = world.characters.find(x => x.id === characterId);
  if (!c) throw new Error('Unknown character.');
  return addMessage(world, c.id, '【本地演示 / Local demo】 ' + c.name + ' 已收到消息。', room);
}
export function initialState() {
  const world = createWorld('星港档案馆 / Starport Archive');
  addCharacter(world, 'Lin', 'A fictional archivist.');
  addCharacter(world, 'Nova', 'A fictional navigator.');
  return {worlds:[world], active:world.id};
}
