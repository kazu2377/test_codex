import { strict as assert } from 'assert';
import { suite, test } from 'mocha';
import { MemoMemento, MemoStore } from '../../src/memoStore';

class InMemoryMemento implements MemoMemento {
  constructor(private readonly store: Record<string, unknown> = {}) {}

  get<T>(key: string, defaultValue: T): T {
    if (Object.prototype.hasOwnProperty.call(this.store, key)) {
      return this.store[key] as T;
    }
    return defaultValue;
  }

  async update(key: string, value: unknown) {
    this.store[key] = value;
  }
}

suite('MemoStore', () => {
  test('adds memos to the top of the list', async () => {
    const store = new MemoStore(new InMemoryMemento());
    const first = await store.add('first memo');
    const second = await store.add('second memo');

    const all = store.getAll();
    assert.strictEqual(all.length, 2);
    assert.strictEqual(all[0].id, second.id);
    assert.strictEqual(all[1].id, first.id);
  });

  test('updates memo text while keeping creation date', async () => {
    const store = new MemoStore(new InMemoryMemento());
    const memo = await store.add('original');

    const result = await store.update(memo.id, 'updated text');
    const [stored] = store.getAll();

    assert.strictEqual(result.text, 'updated text');
    assert.strictEqual(result.createdAt, memo.createdAt);
    assert.strictEqual(stored.text, 'updated text');
  });

  test('removes memo by id', async () => {
    const store = new MemoStore(new InMemoryMemento());
    const memo = await store.add('to delete');

    await store.remove(memo.id);
    assert.strictEqual(store.getAll().length, 0);
  });

  test('rejects empty text on add/update', async () => {
    const store = new MemoStore(new InMemoryMemento());
    await assert.rejects(store.add('   '), /メモの内容が空です/);

    const memo = await store.add('valid');
    await assert.rejects(store.update(memo.id, ''), /メモの内容が空です/);
  });

  test('throws when updating or deleting unknown memo', async () => {
    const store = new MemoStore(new InMemoryMemento());
    await store.add('existing');

    await assert.rejects(store.update('missing', 'x'), /見つかりません/);
    await assert.rejects(store.remove('missing'), /見つかりません/);
  });
});
