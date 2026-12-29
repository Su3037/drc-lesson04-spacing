// The phone sync channel: room format, encryption, de-duplication across brokers, role filtering, reconnection.
import test from 'node:test';
import assert from 'node:assert/strict';
import {startBroker} from './helpers/mini-broker.mjs';
import {connect, newRoom, isRoom, roomFromHash} from '../site/js/sync/sync.js';

const wait = (ms) => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 3000) => { const t0 = Date.now(); while (!f()) { if (Date.now() - t0 > ms) throw new Error('timeout'); await wait(20); } };

test('room ids: 2 × 128 random bits, only from the #room= fragment', () => {
  const r = newRoom();
  assert.ok(isRoom(r)); assert.equal(r.length, 45); assert.notEqual(newRoom(), r);
  assert.equal(roomFromHash(`#room=${r}`), r);
  for (const bad of ['#room=x.y', `#state=${r}`, `#room=${r}x`, '', '#room=']) assert.equal(roomFromHash(bad), null);
  assert.throws(() => connect('nope', 'host')); assert.throws(() => connect(r, 'viewer'));
});

test('host and phone exchange messages through two brokers, each delivered once, own role ignored', async () => {
  const [b1, b2] = await Promise.all([startBroker(), startBroker()]);
  const room = newRoom(), brokers = [b1.url, b2.url];
  const host = connect(room, 'host', {brokers}), phone = connect(room, 'phone', {brokers}), host2 = connect(room, 'host', {brokers});
  const got = {host: [], phone: [], host2: []};
  host.onMessage(m => got.host.push(m)); phone.onMessage(m => got.phone.push(m)); host2.onMessage(m => got.host2.push(m));
  await until(() => host.status === 'open' && phone.status === 'open' && host2.status === 'open');
  await wait(100);
  host.send({type: 'tick', t: 1.5}); host.send({type: 'tick', t: 2});
  phone.send({type: 'cmd', op: 'pause'});
  await until(() => got.phone.length === 2 && got.host.length === 1);
  await wait(200);
  assert.deepEqual(got.phone, [{type: 'tick', t: 1.5}, {type: 'tick', t: 2}]);
  assert.deepEqual(got.host, [{type: 'cmd', op: 'pause'}]);
  assert.deepEqual(got.host2, [{type: 'cmd', op: 'pause'}], 'a host never hears another host');
  assert.equal(b1.stats().published, 3); assert.equal(b2.stats().published, 3);
  // another room on the same topic id but a different key cannot read or inject
  const [id] = room.split('.'), spy = connect(`${id}.${newRoom().split('.')[1]}`, 'phone', {brokers}), heard = [];
  spy.onMessage(m => heard.push(m));
  await until(() => spy.status === 'open'); await wait(100);
  host.send({type: 'tick', t: 3}); spy.send({type: 'cmd', op: 'seek', t: 0});
  await until(() => got.phone.length === 3); await wait(200);
  assert.deepEqual(heard, []); assert.equal(got.host.length, 1);
  [host, phone, host2, spy].forEach(c => c.close());
  await Promise.all([b1.close(), b2.close()]);
});

test('one broker down: the other carries the messages; status reports open', async () => {
  const b = await startBroker(), room = newRoom(), brokers = ['ws://127.0.0.1:9', b.url];
  const host = connect(room, 'host', {brokers}), phone = connect(room, 'phone', {brokers}), got = [];
  phone.onMessage(m => got.push(m));
  await until(() => host.status === 'open' && phone.status === 'open'); await wait(100);
  host.send({type: 'tick', t: 9});
  await until(() => got.length === 1);
  host.close(); phone.close(); await b.close();
});

test('no broker reachable: status becomes error, send reports false', async () => {
  const c = connect(newRoom(), 'phone', {brokers: ['ws://127.0.0.1:9']}), seen = [];
  c.onStatus(s => seen.push(s));
  await until(() => c.status === 'error' || c.status === 'closed');
  assert.equal(c.send({x: 1}), false);
  c.close();
});

test('a message sent right before close() is still delivered', async () => {
  const b = await startBroker(), room = newRoom(), brokers = [b.url];
  const host = connect(room, 'host', {brokers}), phone = connect(room, 'phone', {brokers}), got = [];
  host.onMessage(m => got.push(m));
  await until(() => host.status === 'open' && phone.status === 'open'); await wait(100);
  phone.send({type: 'bye'}); await phone.close();
  await until(() => got.length === 1);
  assert.deepEqual(got, [{type: 'bye'}]);
  host.close(); await b.close();
});
